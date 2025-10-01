import { expect } from "chai";
import { ethers } from "hardhat";

describe("cBTC Escrow (ERC721 path)", () => {
  it("OPEN: deposit→fund→settle", async () => {
    const [seller, buyer, feeCollector] = await ethers.getSigners();

    // mock tokens
    const ERC20 = await ethers.getContractFactory("contracts/test/MockERC20.sol:MockERC20");
    const cbtc = await ERC20.deploy("cBTC","cBTC",18);
    await cbtc.waitForDeployment();

    const ERC721 = await ethers.getContractFactory("contracts/test/MockERC721.sol:MockERC721");
    const nft = await ERC721.deploy("NFT","NFT");
    await nft.waitForDeployment();

    // mint assets
    await (await cbtc.mint(buyer.address, ethers.parseEther("1"))).wait();
    await (await nft.mint(seller.address, 1)).wait();

    // deploy factory
    const Factory = await ethers.getContractFactory("EscrowFactory");
    const factory = await Factory.deploy(feeCollector.address, 200);
    await factory.waitForDeployment();

    // create deal OPEN
    const now = (await ethers.provider.getBlock("latest"))!.timestamp;
    const params = {
      mode: 1, // OPEN
      seller: seller.address,
      buyerIfP2P: ethers.ZeroAddress,
      cbtc: ethers.ZeroAddress, // Native cBTC
      feeCollector: feeCollector.address,
      vault: ethers.ZeroAddress,
      sellerAsset: { kind: 1, token: await nft.getAddress(), idOrAmount: 1n, amount1155: 0n },
      priceCbtc: ethers.parseUnits("0.01", 18),
      feeBps: 50,
      fundDeadline: BigInt(now + 3600),
      settleDeadline: BigInt(now + 7200),
      arbiter: ethers.ZeroAddress
    };

    const tx = await factory.createDeal(params);
    const rc = await tx.wait();
    const e = rc!.logs.find((l: any) => l.fragment?.name === "DealCreated") as any;
    const dealAddr = e.args.deal;

    // approve & deposit seller NFT
    const deal = await ethers.getContractAt("EscrowDeal", dealAddr);
    await (await nft.connect(seller).approve(dealAddr, 1)).wait();
    await (await deal.connect(seller).depositSellerAsset()).wait();

    // fund with native cBTC
    await (await deal.connect(buyer).fund({ value: params.priceCbtc })).wait();

    // settle (anyone)
    await (await deal.connect(buyer).settle()).wait();

    // seller got cBTC minus fee, buyer got NFT
    const sellerBal = await cbtc.balanceOf(seller.address);
    const feeBal = await cbtc.balanceOf(feeCollector.address);
    expect(await nft.ownerOf(1)).to.eq(buyer.address);
    expect(sellerBal).to.eq(params.priceCbtc - (params.priceCbtc * 50n / 10000n));
    expect(feeBal).to.eq(params.priceCbtc * 50n / 10000n);
  });

  it("P2P ERC20 path", async () => {
    const [seller, buyer, fee] = await ethers.getSigners();
    const ERC20 = await ethers.getContractFactory("contracts/test/MockERC20.sol:MockERC20");
    const cbtc = await ERC20.deploy("cBTC","cBTC",18); await cbtc.waitForDeployment();
    const sale20 = await ERC20.deploy("SALE","SALE",18); await sale20.waitForDeployment();

    await (await cbtc.mint(buyer.address, ethers.parseEther("5"))).wait();
    await (await sale20.mint(seller.address, ethers.parseEther("1000"))).wait();

    const Factory = await ethers.getContractFactory("EscrowFactory");
    const factory = await Factory.deploy(fee.address, 200);
    await factory.waitForDeployment();

    const now = (await ethers.provider.getBlock("latest"))!.timestamp;
    const params = {
      mode: 0, // P2P
      seller: seller.address,
      buyerIfP2P: buyer.address,
      cbtc: ethers.ZeroAddress, // Native cBTC
      feeCollector: fee.address,
      vault: ethers.ZeroAddress,
      sellerAsset: { kind: 0, token: await sale20.getAddress(), idOrAmount: ethers.parseEther("50"), amount1155: 0n },
      priceCbtc: ethers.parseUnits("0.5",18),
      feeBps: 100, // 1%
      fundDeadline: BigInt(now + 3600),
      settleDeadline: BigInt(now + 7200),
      arbiter: ethers.ZeroAddress
    };
    const tx = await factory.createDeal(params); const rc = await tx.wait();
    const ev = rc!.logs.find((l:any)=> l.fragment?.name==="DealCreated");
    const dealAddr = ev.args.deal;

    const deal = await ethers.getContractAt("EscrowDeal", dealAddr);

    // seller approve ERC20 asset then deposit
    await (await sale20.connect(seller).approve(dealAddr, params.sellerAsset.idOrAmount)).wait();
    await (await deal.connect(seller).depositSellerAsset()).wait();

    // fund with native cBTC
    await (await deal.connect(buyer).fund({ value: params.priceCbtc })).wait();

    // settle
    await (await deal.connect(seller).settle()).wait();

    expect(await sale20.balanceOf(buyer.address)).to.eq(params.sellerAsset.idOrAmount);
  });

  it("OPEN ERC1155 refund path", async () => {
    const [seller, buyer, fee] = await ethers.getSigners();
    const ERC20 = await ethers.getContractFactory("contracts/test/MockERC20.sol:MockERC20");
    const cbtc = await ERC20.deploy("cBTC","cBTC",18); await cbtc.waitForDeployment();
    const E1155 = await ethers.getContractFactory("contracts/test/MockERC1155.sol:MockERC1155");
    const m1155 = await E1155.deploy(); await m1155.waitForDeployment();

    await (await cbtc.mint(buyer.address, ethers.parseEther("1"))).wait();
    // seller KHÔNG deposit — để test refund

    const Factory = await ethers.getContractFactory("EscrowFactory");
    const factory = await Factory.deploy(fee.address, 200); await factory.waitForDeployment();

    const now = (await ethers.provider.getBlock("latest"))!.timestamp;
    const params = {
      mode: 1, seller: seller.address, buyerIfP2P: ethers.ZeroAddress,
      cbtc: ethers.ZeroAddress, // Native cBTC feeCollector: fee.address, vault: ethers.ZeroAddress,
      sellerAsset: { kind: 2, token: await m1155.getAddress(), idOrAmount: 7n, amount1155: 10n },
      priceCbtc: ethers.parseUnits("0.1",18), feeBps: 0,
      fundDeadline: BigInt(now + 60),
      settleDeadline: BigInt(now + 70),
      arbiter: ethers.ZeroAddress
    };
    const tx = await factory.createDeal(params); const rc = await tx.wait();
    const ev = rc!.logs.find((l:any)=> l.fragment?.name==="DealCreated");
    const dealAddr = ev.args.deal;
    const deal = await ethers.getContractAt("EscrowDeal", dealAddr);

    // fund with native cBTC
    await (await deal.connect(buyer).fund({ value: params.priceCbtc })).wait();

    // fast-forward (Hardhat only)
    await ethers.provider.send("evm_increaseTime",[80]); await ethers.provider.send("evm_mine",[]);

    await (await deal.connect(buyer).refund()).wait();
    expect(await cbtc.balanceOf(buyer.address)).to.eq(ethers.parseEther("1")); // all back
  });
});

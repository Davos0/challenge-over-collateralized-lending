import { ethers } from "hardhat";
import * as dotenv from "dotenv";
dotenv.config();

async function main() {
  const provider = ethers.provider;
  const privateKey = process.env.DEPLOYER_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("DEPLOYER_PRIVATE_KEY not found in .env");
  }
  const deployer = new ethers.Wallet(privateKey, provider);
  console.log("Initializing DEX with account:", deployer.address);

  const corn = await ethers.getContract("Corn", deployer);
  const dex = await ethers.getContract("CornDEX", deployer);

  console.log("Corn address:", await corn.getAddress());
  console.log("DEX address:", await dex.getAddress());

  // Check liquidity
  const totalLiquidity = await dex.totalLiquidity();
  console.log("Current DEX Liquidity:", totalLiquidity.toString());

  if (totalLiquidity > 0n) {
    console.log("DEX already initialized!");
    return;
  }

  // Check balance
  const balance = await corn.balanceOf(deployer.address);
  console.log("Deployer Corn Balance:", ethers.formatEther(balance));

  // Check owner
  const owner = await corn.owner();
  console.log("Corn Contract Owner:", owner);
  console.log("Deployer Address:   ", deployer.address);

  if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
    console.error("ERROR: Deployer is NOT the owner of Corn contract!");
    // If not owner, we can't mint. But maybe we already have tokens?
    if (balance === 0n) {
      console.error("And deployer has no CORN. Cannot proceed.");
      return;
    }
  }

  const amountToInit = ethers.parseEther("10"); // 10 CORN
  const ethToInit = ethers.parseEther("0.01"); // 0.01 ETH

  if (balance < amountToInit) {
    console.log("Minting 1000 CORN to deployer...");
    try {
      const tx = await corn.mintTo(deployer.address, ethers.parseEther("1000"));
      console.log("Mint tx sent:", tx.hash);
      await tx.wait();
      console.log("Minted!");
    } catch (e) {
      console.error("Minting failed:", e);
      return;
    }
  }

  // Approve
  const allowance = await corn.allowance(deployer.address, await dex.getAddress());
  console.log("Current Allowance:", ethers.formatEther(allowance));

  if (allowance < amountToInit) {
    console.log("Approving DEX...");
    const tx = await corn.approve(await dex.getAddress(), ethers.parseEther("1000"));
    await tx.wait();
    console.log("Approved!");
  }

  // Init
  console.log("Initializing DEX...");
  try {
    const tx = await dex.init(amountToInit, { value: ethToInit });
    console.log("Init tx sent:", tx.hash);
    await tx.wait();
    console.log("DEX Initialized successfully!");
  } catch (error) {
    console.error("Initialization failed:", error);
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

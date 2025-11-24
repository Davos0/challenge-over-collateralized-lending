import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";
import { Contract } from "ethers";

const fundLending: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();

  // Only run on testnets/mainnets (localhost is handled in 00_deploy)
  if (hre.network.name === "localhost" || hre.network.name === "hardhat") {
    return;
  }

  console.log("----------------------------------------------------");
  console.log("Checking Lending contract funding...");

  const cornToken = await hre.ethers.getContract<Contract>("Corn", deployer);
  const lending = await hre.ethers.getContract<Contract>("Lending", deployer);

  const lendingBalance = await cornToken.balanceOf(lending.target);
  console.log(`Lending Contract CORN Balance: ${hre.ethers.formatEther(lendingBalance)}`);

  const amountToFund = hre.ethers.parseEther("1000"); // 1000 CORN

  if (lendingBalance < amountToFund) {
    console.log(`Funding Lending contract with 1000 CORN...`);
    try {
      const tx = await cornToken.mintTo(lending.target, amountToFund);
      console.log(`Mint tx sent: ${tx.hash}`);
      await tx.wait();
      console.log("Successfully funded Lending contract!");
    } catch (e) {
      console.error("Error funding Lending contract:", e);
    }
  } else {
    console.log("Lending contract already has sufficient funds.");
  }
};

export default fundLending;
fundLending.tags = ["FundLending"];

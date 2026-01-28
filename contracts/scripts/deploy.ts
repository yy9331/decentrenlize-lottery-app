import hre from "hardhat";

async function main() {
  console.log("开始部署 DLottery 合约到 Sepolia 测试网...");
  
  const lottery = await hre.viem.deployContract("DLottery");
  
  console.log("DLottery 合约已部署!");
  console.log("合约地址:", lottery.address);
  console.log("\n请将以下地址添加到前端环境变量:");
  console.log(`NEXT_PUBLIC_CONTRACT_ADDRESS=${lottery.address}`);
  console.log("\n部署完成!");
  console.log("\n可以在以下链接查看合约:");
  console.log(`https://sepolia.etherscan.io/address/${lottery.address}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

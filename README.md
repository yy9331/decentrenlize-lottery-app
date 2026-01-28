# 去中心化幸运转盘抽奖应用

基于 Sepolia 测试链的去中心化抽奖应用，使用智能合约实现公平透明的抽奖机制。

## 项目结构

```
decentralized-lottery-app/
├── contracts/          # 智能合约
│   ├── contracts/
│   │   └── DLottery.sol
│   ├── scripts/
│   │   └── deploy.ts
│   └── hardhat.config.ts
├── frontend/          # Next.js 前端应用
│   ├── app/
│   │   ├── page.tsx   # 主页面（转盘抽奖界面）
│   │   └── layout.tsx
│   └── lib/
│       ├── abi.ts     # 合约 ABI
│       └── constants.ts
└── backend/           # Express 后端 API
    └── src/
        └── index.js
```

## 功能特性

- 🎰 幸运转盘抽奖界面
- 🔐 Web3 钱包连接（MetaMask）
- 📝 用户注册系统
- 🎫 彩票购买（0.001 ETH/张）
- 🎲 公平随机抽奖（5人参与后开奖）
- 💰 自动奖金分配和领取
- 📊 抽奖历史记录

## 快速开始

### 1. 安装依赖

```bash
# 安装合约依赖
cd contracts
pnpm install

# 安装前端依赖
cd ../frontend
pnpm install

# 安装后端依赖
cd ../backend
pnpm install
```

### 2. 配置环境变量

#### 合约部署配置 (`contracts/.env`)

```env
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
DEPLOYER_PRIVATE_KEY=your_private_key
```

#### 前端配置 (`frontend/.env.local`)

```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0xYourDeployedContractAddress
NEXT_PUBLIC_BACKEND_URL=http://localhost:4000
```

#### 后端配置 (`backend/.env`)

```env
PORT=4000
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=dlottery
```

### 3. 部署智能合约

```bash
cd contracts
pnpm run deploy:sepolia
```

部署成功后，将合约地址复制到前端的 `.env.local` 文件中。

### 4. 初始化数据库

```bash
cd backend
mysql -u your_user -p dlottery < schema.sql
```

### 5. 启动应用

```bash
# 启动后端（终端1）
cd backend
pnpm run dev

# 启动前端（终端2）
cd frontend
pnpm run dev
```

前端将在 http://localhost:3000 运行

## 使用说明

1. **连接钱包**: 点击"连接钱包"按钮，使用 MetaMask 连接
2. **注册账户**: 首次使用需要注册（免费）
3. **购买彩票**: 点击"购买彩票"按钮，支付 0.001 ETH
4. **等待开奖**: 当有 5 人参与后，可以点击"开始抽奖"
5. **查看结果**: 转盘会旋转并显示中奖号码
6. **领取奖金**: 如果中奖，点击"领取奖金"按钮

## 合约规则

- 每张彩票价格: 0.001 ETH
- 最大参与人数: 5 人
- 最大票数: 10 张（1-10号）
- 开奖条件: 满 5 人后可以开奖
- 中奖规则: 随机选择 1-10 号中的一张票

## 技术栈

- **智能合约**: Solidity 0.8.20, Hardhat, Viem
- **前端**: Next.js 14, React, TypeScript, Tailwind CSS, Ethers.js
- **后端**: Express.js, MySQL
- **测试网**: Sepolia

## 注意事项

- 本应用使用 Sepolia 测试网，需要测试 ETH
- 确保 MetaMask 连接到 Sepolia 网络
- 首次使用需要从 Sepolia 水龙头获取测试 ETH
- 合约部署后地址需要更新到前端配置

## 开发

### 编译合约

```bash
cd contracts
pnpm run compile
```

### 运行前端开发服务器

```bash
cd frontend
pnpm run dev
```

### 运行后端开发服务器

```bash
cd backend
pnpm run dev
```

## 许可证

MIT

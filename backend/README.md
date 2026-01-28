# Backend 设置说明

## 使用 Docker 启动 PostgreSQL

### 1. 启动数据库

在项目根目录运行：

```bash
docker-compose up -d
```

这会启动 PostgreSQL 容器，使用以下默认配置：
- 端口: 5432
- 用户名: dlottery_user
- 密码: dlottery_password
- 数据库名: dlottery

### 2. 初始化数据库表

```bash
# 方法1: 使用 psql 命令
docker exec -i dlottery-postgres psql -U dlottery_user -d dlottery < schema.sql

# 方法2: 直接复制 SQL 到容器中执行
docker exec -i dlottery-postgres psql -U dlottery_user -d dlottery -c "$(cat schema.sql)"
```

### 3. 配置环境变量

复制 `env.example` 为 `.env`：

```bash
cp env.example .env
```

`.env` 文件已经配置好了默认值，可以直接使用。

### 4. 安装依赖

```bash
pnpm install
```

### 5. 启动后端服务

```bash
pnpm run dev
```

## 停止数据库

```bash
docker-compose down
```

## 查看数据库日志

```bash
docker-compose logs postgres
```

## 连接到数据库

```bash
docker exec -it dlottery-postgres psql -U dlottery_user -d dlottery
```

## 重置数据库

如果需要清空数据重新开始：

```bash
docker-compose down -v
docker-compose up -d
# 然后重新运行 schema.sql
```

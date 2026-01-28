"use client";

import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { DLOTTERY_ABI } from "@/lib/abi";
import { CONTRACT_ADDRESS, BACKEND_URL } from "@/lib/constants";

interface DrawInfo {
  drawId: bigint;
  createdAt: bigint;
  participantsCount: number;
  prize: bigint;
  drawn: boolean;
  luckyNumber: number;
  winner: string;
  claimed: boolean;
  noWinner: boolean;
}

export default function Home() {
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);
  const [account, setAccount] = useState<string>("");
  const [isRegistered, setIsRegistered] = useState(false);
  const [currentDraw, setCurrentDraw] = useState<DrawInfo | null>(null);
  const [tickets, setTickets] = useState<(string | null)[]>([]);
  const [myTicket, setMyTicket] = useState<number | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    checkConnection();
  }, []);

  useEffect(() => {
    if (provider && account) {
      loadData();
    }
  }, [provider, account]);

  const getMetaMaskProvider = () => {
    if (typeof window === "undefined") return null;
    
    // 优先使用 MetaMask
    if (window.ethereum?.isMetaMask) {
      return window.ethereum;
    }
    
    // 如果 window.ethereum 是数组，查找 MetaMask
    if (Array.isArray(window.ethereum?.providers)) {
      const metaMask = window.ethereum.providers.find(
        (provider: any) => provider.isMetaMask
      );
      if (metaMask) return metaMask;
    }
    
    // 回退到第一个可用的 provider
    return window.ethereum || null;
  };

  const checkConnection = async () => {
    const ethereum = getMetaMaskProvider();
    if (ethereum) {
      try {
        const provider = new ethers.BrowserProvider(ethereum);
        setProvider(provider);
        const accounts = await provider.listAccounts();
        if (accounts.length > 0) {
          setAccount(accounts[0].address);
          const signer = await provider.getSigner();
          setSigner(signer);
        }
      } catch (error) {
        console.error("检查连接失败:", error);
      }
    }
  };

  const connectWallet = async () => {
    const ethereum = getMetaMaskProvider();
    if (ethereum) {
      try {
        const provider = new ethers.BrowserProvider(ethereum);
        await provider.send("eth_requestAccounts", []);
        const signer = await provider.getSigner();
        const address = await signer.getAddress();
        setProvider(provider);
        setSigner(signer);
        setAccount(address);
      } catch (error: any) {
        if (error.code === 4001) {
          setMessage("用户拒绝了连接请求");
        } else {
          setMessage("连接钱包失败: " + (error.message || "未知错误"));
        }
      }
    } else {
      setMessage("请安装 MetaMask 钱包");
    }
  };

  const loadData = async () => {
    if (!signer || !account) {
      console.log("loadData: 缺少 signer 或 account");
      return;
    }
    
    // 不设置 loading，避免影响 UI 交互
    try {
      const contract = new ethers.Contract(
        CONTRACT_ADDRESS,
        DLOTTERY_ABI,
        signer
      );

      // 检查是否已注册
      const registered = await contract.isRegistered(account);
      console.log("注册状态:", registered);
      setIsRegistered(registered);

      // 获取当前抽奖信息
      const draw = await contract.getCurrentDraw();
      console.log("当前抽奖信息:", draw);
      
      if (draw.drawId > 0) {
        setCurrentDraw({
          drawId: draw.drawId,
          createdAt: draw.createdAt,
          participantsCount: Number(draw.participantsCount),
          prize: draw.prize,
          drawn: draw.drawn,
          luckyNumber: Number(draw.luckyNumber),
          winner: draw.winner,
          claimed: draw.claimed,
          noWinner: draw.noWinner,
        });

        // 获取所有票
        const drawTickets = await contract.getDrawTickets(draw.drawId);
        setTickets(drawTickets);

        // 找到我的票号
        const myTicketIndex = drawTickets.findIndex(
          (addr: string) => addr && addr.toLowerCase() === account.toLowerCase()
        );
        if (myTicketIndex >= 0) {
          setMyTicket(myTicketIndex + 1);
        } else {
          setMyTicket(null);
        }
      } else {
        // 没有进行中的抽奖
        setCurrentDraw(null);
        setTickets([]);
        setMyTicket(null);
      }
    } catch (error) {
      console.error("加载数据失败:", error);
      setMessage("加载数据失败: " + (error as Error).message);
    }
  };

  const register = async () => {
    if (!signer) {
      setMessage("请先连接钱包");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const contract = new ethers.Contract(
        CONTRACT_ADDRESS,
        DLOTTERY_ABI,
        signer
      );
      
      // 先检查是否已注册
      const alreadyRegistered = await contract.isRegistered(account);
      if (alreadyRegistered) {
        setIsRegistered(true);
        setMessage("您已经注册过了");
        await loadData();
        setLoading(false);
        return;
      }
      
      // 发送注册交易
      console.log("发送注册交易...");
      const tx = await contract.register();
      console.log("交易已发送，等待确认...", tx.hash);
      setMessage("交易已发送，等待确认...");
      
      await tx.wait();
      console.log("交易已确认");
      
      setIsRegistered(true);
      setMessage("注册成功！");
      await loadData();
    } catch (error: any) {
      console.error("注册错误:", error);
      if (error.code === 4001) {
        setMessage("用户拒绝了交易");
      } else if (error.reason) {
        setMessage("注册失败: " + error.reason);
      } else if (error.message) {
        setMessage("注册失败: " + error.message);
      } else {
        setMessage("注册失败，请重试");
      }
    } finally {
      setLoading(false);
    }
  };

  const buyTicket = async () => {
    if (!signer) return;
    setLoading(true);
    try {
      const contract = new ethers.Contract(
        CONTRACT_ADDRESS,
        DLOTTERY_ABI,
        signer
      );
      const ticketPrice = ethers.parseEther("0.001");
      const tx = await contract.buyTicket({ value: ticketPrice });
      await tx.wait();
      setMessage("购票成功！");
      await loadData();
    } catch (error: any) {
      setMessage(error.reason || "购票失败");
    } finally {
      setLoading(false);
    }
  };

  const performDraw = async () => {
    if (!signer) return;
    setLoading(true);
    setIsSpinning(true);
    try {
      const contract = new ethers.Contract(
        CONTRACT_ADDRESS,
        DLOTTERY_ABI,
        signer
      );
      const tx = await contract.performDraw();
      const receipt = await tx.wait();

      // 从事件中获取中奖号码
      const event = receipt.logs.find(
        (log: any) =>
          log.topics[0] ===
          ethers.id("DrawPerformed(uint256,uint8,address)")
      );
      if (event) {
        const decoded = contract.interface.decodeEventLog(
          "DrawPerformed",
          event.data,
          event.topics
        );
        const luckyNumber = Number(decoded.luckyNumber);

        // 转盘动画
        // CSS角度系统：0度是顶部（12点），90度是右侧（3点），180度是底部（6点），270度是左侧（9点）
        // 转盘的conic-gradient从0度（顶部）开始，每个扇形36度
        // 数字位置（从顶部开始计算）：
        //  数字1: 18度, 数字2: 54度, 数字3: 90度, 数字4: 126度, 数字5: 162度,
        //  数字6: 198度, 数字7: 234度, 数字8: 270度, 数字9: 306度, 数字10: 342度
        // 指针在右侧（90度方向）
        // 要让中奖号码转到指针位置（90度），需要计算旋转角度
        // 如果数字在X度（从顶部计算），要转到90度（右侧），需要旋转 (90 - X) 度
        // 但由于转盘顺时针旋转，如果X < 90，需要旋转 (90 - X + 360) = (450 - X) 度
        // 简化：旋转 (90 - X) 度，如果结果为负，加360度
        const baseRotation = wheelRotation % 360; // 获取当前角度
        const luckyNumberAngle = (luckyNumber - 1) * 36 + 18; // 中奖号码的角度（从顶部计算）
        // 计算旋转角度：让中奖号码转到指针位置（90度）
        let rotationToPointer = 90 - luckyNumberAngle;
        // 如果角度为负，加360度（相当于逆时针转，但CSS rotate会处理）
        if (rotationToPointer < 0) {
          rotationToPointer += 360;
        }
        // 转盘旋转5圈 + 精确对齐到指针位置
        const targetRotation = baseRotation + 360 * 5 + rotationToPointer;
        setWheelRotation(targetRotation);

        // 保存到后端
        // 检查 winner 是否是零地址，如果是则设为 null
        const winnerAddress = decoded.winner && decoded.winner !== ethers.ZeroAddress 
          ? decoded.winner 
          : null;
        
        // 将 prize 从 wei 转换为 ETH 字符串
        const prizeInEth = ethers.formatEther(currentDraw?.prize || 0);
        
        await fetch(`${BACKEND_URL}/draws`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            drawId: Number(currentDraw?.drawId),
            luckyNumber: luckyNumber,
            winner: winnerAddress,
            prize: prizeInEth, // 使用 ETH 单位而不是 wei
            drawnAt: new Date().toISOString().slice(0, 19).replace("T", " "),
          }),
        });

        setTimeout(async () => {
          setIsSpinning(false);
          await loadData();
          setMessage(`抽奖完成！中奖号码: ${luckyNumber}`);
        }, 4000);
      }
    } catch (error: any) {
      setIsSpinning(false);
      setMessage(error.reason || "抽奖失败");
    } finally {
      setLoading(false);
    }
  };

  const claimPrize = async () => {
    if (!signer || !currentDraw) return;
    setLoading(true);
    try {
      const contract = new ethers.Contract(
        CONTRACT_ADDRESS,
        DLOTTERY_ABI,
        signer
      );
      const tx = await contract.claimPrize(currentDraw.drawId);
      await tx.wait();
      setMessage("奖金已领取！可以开始新的抽奖了");
      await loadData();
      // 领取奖金后，重置转盘旋转角度，为下次抽奖做准备
      setWheelRotation(0);
    } catch (error: any) {
      setMessage(error.reason || "领取失败");
    } finally {
      setLoading(false);
    }
  };

  const startNewDraw = async () => {
    if (!signer) return;
    setLoading(true);
    try {
      const contract = new ethers.Contract(
        CONTRACT_ADDRESS,
        DLOTTERY_ABI,
        signer
      );
      const tx = await contract.startNewDraw();
      await tx.wait();
      setMessage("新抽奖已开始！");
      // 重置转盘旋转角度和状态
      setWheelRotation(0);
      setIsSpinning(false);
      setMyTicket(null);
      await loadData();
    } catch (error: any) {
      setMessage(error.reason || "开始新抽奖失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-center mb-8 text-purple-400">
          去中心化幸运转盘
        </h1>

        {!account ? (
          <div className="text-center">
            <button
              onClick={connectWallet}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg text-white font-semibold"
            >
              连接钱包
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-slate-800 rounded-lg p-4">
              <p className="text-sm text-slate-400">钱包地址:</p>
              <p className="text-purple-300 font-mono text-sm break-all">
                {account}
              </p>
            </div>

            {message && (
              <div className="bg-yellow-900/50 border border-yellow-600 rounded-lg p-4">
                <p className="text-yellow-200">{message}</p>
              </div>
            )}

            {!isRegistered && (
              <div className="bg-slate-800 rounded-lg p-6 text-center">
                <p className="mb-4">您还未注册，请先注册参与抽奖</p>
                <button
                  onClick={register}
                  disabled={loading}
                  className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-lg text-white font-semibold"
                >
                  注册
                </button>
              </div>
            )}

            {isRegistered && (
              <>
                <div className="grid md:grid-cols-2 gap-6">
                  {/* 转盘区域 */}
                  <div className="bg-slate-800 rounded-lg p-8 flex flex-col items-center">
                    <div className="wheel-wrapper mb-6">
                      <div
                        className="wheel"
                        style={{
                          transform: `rotate(${wheelRotation}deg)`,
                        }}
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num, idx) => {
                          // CSS角度：0度是顶部（12点），90度是右侧（3点），180度是底部（6点），270度是左侧（9点）
                          // 转盘的conic-gradient从0度（顶部）开始
                          // 指针在右侧（90度方向）
                          // 每个扇形36度，数字放在扇形的中心位置
                          // 扇形从0度开始：0-36(数字1), 36-72(数字2), 72-108(数字3), 108-144(数字4), ...
                          const sectorAngle = idx * 36; // 扇形的起始角度（从顶部开始）
                          const centerAngle = sectorAngle + 18; // 扇形的中心角度（36/2）
                          const radius = 110; // 距离中心的距离
                          // 转换为弧度，注意CSS的0度是顶部，需要调整
                          const radian = ((centerAngle - 90) * Math.PI) / 180; // 减去90度，让0度对应右侧
                          const x = Math.cos(radian) * radius;
                          const y = Math.sin(radian) * radius;
                          
                          return (
                            <div
                              key={num}
                              className="wheel-label"
                              style={{
                                position: "absolute",
                                top: "50%",
                                left: "50%",
                                // 移动到扇形中心位置，然后旋转使数字文字与半径方向对齐
                                transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${centerAngle}deg)`,
                                transformOrigin: "center center",
                                textAlign: "center",
                                width: "24px",
                                height: "24px",
                                lineHeight: "24px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              {num}
                            </div>
                          );
                        })}
                      </div>
                      <div className="wheel-pointer"></div>
                    </div>

                    {currentDraw && !currentDraw.drawn && (
                      <div className="text-center space-y-4 w-full">
                        {myTicket === null ? (
                          <button
                            onClick={buyTicket}
                            disabled={loading || currentDraw.participantsCount >= 1}
                            className="w-full px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-lg text-white font-semibold"
                          >
                            购买彩票 (0.001 ETH)
                          </button>
                        ) : (
                          <p className="text-purple-300">
                            您的票号: {myTicket}
                          </p>
                        )}

                        {/* TODO: 测试模式 - 临时改为1人即可开奖，验证完成后恢复为5人 */}
                        {currentDraw.participantsCount === 1 && (
                          <button
                            onClick={performDraw}
                            disabled={loading || isSpinning}
                            className="w-full px-6 py-3 bg-yellow-600 hover:bg-yellow-700 disabled:opacity-50 rounded-lg text-white font-semibold"
                          >
                            {isSpinning ? "转盘中..." : "开始抽奖"}
                          </button>
                        )}
                      </div>
                    )}

                    {currentDraw && currentDraw.drawn && (
                      <div className="text-center space-y-4 w-full">
                        <p className="text-2xl font-bold text-yellow-400">
                          中奖号码: {currentDraw.luckyNumber}
                        </p>
                        {currentDraw.winner.toLowerCase() ===
                          account.toLowerCase() &&
                          !currentDraw.claimed && (
                            <button
                              onClick={claimPrize}
                              disabled={loading}
                              className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 disabled:opacity-50 rounded-lg text-white font-semibold"
                            >
                              领取奖金
                            </button>
                          )}
                        {currentDraw.claimed && (
                          <p className="text-green-400">奖金已领取</p>
                        )}
                        {currentDraw.winner.toLowerCase() !==
                          account.toLowerCase() &&
                          currentDraw.winner !== ethers.ZeroAddress && (
                            <p className="text-slate-400">
                              中奖者: {currentDraw.winner.slice(0, 6)}...
                              {currentDraw.winner.slice(-4)}
                            </p>
                          )}
                        {currentDraw.noWinner && (
                          <p className="text-slate-400">本次抽奖没有获胜者</p>
                        )}
                        {/* 抽奖完成后，如果没有获胜者或奖金已领取，显示开始新抽奖按钮 */}
                        {(currentDraw.noWinner || currentDraw.claimed) && (
                          <button
                            onClick={startNewDraw}
                            disabled={loading}
                            className="w-full px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-lg text-white font-semibold mt-4"
                          >
                            开始新抽奖
                          </button>
                        )}
                      </div>
                    )}

                    {!currentDraw && (
                      <button
                        onClick={startNewDraw}
                        disabled={loading}
                        className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 rounded-lg text-white font-semibold"
                      >
                        开始新抽奖
                      </button>
                    )}
                  </div>

                  {/* 信息面板 */}
                  <div className="bg-slate-800 rounded-lg p-6 space-y-4">
                    <h2 className="text-2xl font-bold text-purple-400">
                      抽奖信息
                    </h2>
                    {currentDraw ? (
                      <>
                        <div>
                          <p className="text-slate-400 text-sm">抽奖ID</p>
                          <p className="text-white font-mono">
                            #{currentDraw.drawId.toString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-sm">参与人数</p>
                          <p className="text-white">
                            {currentDraw.participantsCount} / 1 {/* TODO: 测试模式 - 临时改为1，验证完成后恢复为5 */}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-sm">奖池</p>
                          <p className="text-white">
                            {currentDraw.claimed ? "0.000" : ethers.formatEther(currentDraw.prize)} ETH
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-sm">状态</p>
                          <p className="text-white">
                            {currentDraw.drawn
                              ? currentDraw.claimed
                                ? "已结束"
                                : "已开奖"
                              : "进行中"}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-sm">已售出票号</p>
                          <div className="flex flex-wrap gap-2 mt-2">
                        {tickets.map(
                          (addr: string | null, idx: number) =>
                            addr && (
                              <span
                                key={idx}
                                className={`px-3 py-1 rounded ${
                                  addr.toLowerCase() === account.toLowerCase()
                                    ? "bg-purple-600 text-white"
                                    : "bg-slate-700 text-slate-300"
                                }`}
                              >
                                {idx + 1}
                              </span>
                            )
                        )}
                          </div>
                        </div>
                      </>
                    ) : (
                      <p className="text-slate-400">暂无进行中的抽奖</p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

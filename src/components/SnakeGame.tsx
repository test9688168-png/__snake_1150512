import type React from 'react';
import { useEffect, useRef, useState, useCallback } from 'react';
import { Trophy, RefreshCcw, Play, Pause, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * 型別定義
 */
interface Point {
  x: number;
  y: number;
}

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

const GRID_SIZE = 20;
const INITIAL_SPEED = 150;
const MIN_SPEED = 60;
const SPEED_INCREMENT = 2;

const SnakeGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // 遊戲狀態
  const [snake, setSnake] = useState<Point[]>([
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ]);
  const [food, setFood] = useState<Point>({ x: 15, y: 15 });
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [nextDirection, setNextDirection] = useState<Direction>('RIGHT');
  const [isGameOver, setIsGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });

  // 遊戲迴圈計時器
  const lastMoveTimeRef = useRef<number>(0);
  const requestRef = useRef<number>(null);

  // 初始化最高分
  useEffect(() => {
    const saved = localStorage.getItem('snake-high-score');
    if (saved) setHighScore(parseInt(saved, 10));
  }, []);

  // 處理畫布大小，使其在不同螢幕上保持適當比例
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const { width } = containerRef.current.getBoundingClientRect();
        const newWidth = Math.floor((width - 40) / GRID_SIZE) * GRID_SIZE;
        const newHeight = Math.min(600, Math.floor(window.innerHeight * 0.6 / GRID_SIZE) * GRID_SIZE);
        setCanvasSize({ width: Math.max(newWidth, 300), height: newHeight });
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // 隨機生成食物
  const generateFood = useCallback((currentSnake: Point[]) => {
    const cols = Math.floor(canvasSize.width / GRID_SIZE);
    const rows = Math.floor(canvasSize.height / GRID_SIZE);
    
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * cols),
        y: Math.floor(Math.random() * rows),
      };
      // 確保食物不會出現在蛇身體上
      const isOnSnake = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!isOnSnake) break;
    }
    setFood(newFood);
  }, [canvasSize]);

  // 重置遊戲
  const resetGame = () => {
    setSnake([
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ]);
    setDirection('RIGHT');
    setNextDirection('RIGHT');
    setScore(0);
    setIsGameOver(false);
    setIsPaused(false);
    generateFood([{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]);
  };

  // 處理鍵盤事件
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
          if (direction !== 'DOWN') setNextDirection('UP');
          break;
        case 'ArrowDown':
          if (direction !== 'UP') setNextDirection('DOWN');
          break;
        case 'ArrowLeft':
          if (direction !== 'RIGHT') setNextDirection('LEFT');
          break;
        case 'ArrowRight':
          if (direction !== 'LEFT') setNextDirection('RIGHT');
          break;
        case ' ': // 空白鍵暫停
          setIsPaused(prev => !prev);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  // 移動邏輯
  const moveSnake = useCallback(() => {
    if (isGameOver || isPaused) return;

    setDirection(nextDirection);
    
    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = { ...head };

      switch (nextDirection) {
        case 'UP': newHead.y -= 1; break;
        case 'DOWN': newHead.y += 1; break;
        case 'LEFT': newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
      }

      // 檢查牆壁碰撞
      const cols = Math.floor(canvasSize.width / GRID_SIZE);
      const rows = Math.floor(canvasSize.height / GRID_SIZE);
      
      if (newHead.x < 0 || newHead.x >= cols || newHead.y < 0 || newHead.y >= rows) {
        setIsGameOver(true);
        return prevSnake;
      }

      // 檢查自身碰撞
      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setIsGameOver(true);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // 檢查是否吃到食物
      if (newHead.x === food.x && newHead.y === food.y) {
        const newScore = score + 10;
        setScore(newScore);
        if (newScore > highScore) {
          setHighScore(newScore);
          localStorage.setItem('snake-high-score', newScore.toString());
        }
        generateFood(newSnake);
      } else {
        newSnake.pop(); // 沒吃到食物，移除尾巴
      }

      return newSnake;
    });
  }, [nextDirection, food, isGameOver, isPaused, canvasSize, score, highScore, generateFood]);

  // 繪製畫布
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 清除畫布
    ctx.fillStyle = '#0f172a'; // Slate 900
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 繪製格線 (選用，增加質感)
    ctx.strokeStyle = '#1e293b'; // Slate 800
    ctx.lineWidth = 1;
    for (let x = 0; x <= canvas.width; x += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // 繪製食物 (發光效果)
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#f43f5e'; // Rose 500
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(
      food.x * GRID_SIZE + GRID_SIZE / 2,
      food.y * GRID_SIZE + GRID_SIZE / 2,
      GRID_SIZE / 2 - 2,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.shadowBlur = 0;

    // 繪製蛇
    snake.forEach((segment, index) => {
      const isHead = index === 0;
      
      // 漸層色：從頭部到尾部逐漸變暗或換色
      const ratio = 1 - (index / snake.length);
      ctx.fillStyle = isHead ? '#10b981' : `rgba(16, 185, 129, ${0.4 + ratio * 0.6})`;
      
      // 添加微弱發光 (僅頭部或整體依比例)
      if (isHead) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#10b981';
      } else {
        ctx.shadowBlur = 0;
      }
      
      const padding = 1.5;
      const r = 4; // 圓角
      
      // 繪製帶圓角的矩形
      const x = segment.x * GRID_SIZE + padding;
      const y = segment.y * GRID_SIZE + padding;
      const w = GRID_SIZE - padding * 2;
      const h = GRID_SIZE - padding * 2;
      
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
      
      // 繪製蛇的眼睛 (蛇頭)
      if (isHead) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#064e3b'; // 深綠色眼睛底
        const eyeSize = 3.5;
        const eyeOffset = 5.5;
        
        ctx.beginPath();
        if (direction === 'RIGHT') {
          ctx.arc(x + w - eyeOffset + 2, y + 5, eyeSize / 2, 0, Math.PI * 2);
          ctx.arc(x + w - eyeOffset + 2, y + h - 5, eyeSize / 2, 0, Math.PI * 2);
        } else if (direction === 'LEFT') {
          ctx.arc(x + eyeOffset - 2, y + 5, eyeSize / 2, 0, Math.PI * 2);
          ctx.arc(x + eyeOffset - 2, y + h - 5, eyeSize / 2, 0, Math.PI * 2);
        } else if (direction === 'UP') {
          ctx.arc(x + 5, y + eyeOffset - 2, eyeSize / 2, 0, Math.PI * 2);
          ctx.arc(x + w - 5, y + eyeOffset - 2, eyeSize / 2, 0, Math.PI * 2);
        } else if (direction === 'DOWN') {
          ctx.arc(x + 5, y + h - eyeOffset + 2, eyeSize / 2, 0, Math.PI * 2);
          ctx.arc(x + w - 5, y + h - eyeOffset + 2, eyeSize / 2, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    });
  }, [snake, food, canvasSize, direction]);

  // 遊戲迴圈
  const animate = useCallback((time: number) => {
    const speed = Math.max(MIN_SPEED, INITIAL_SPEED - Math.floor(score / 50) * SPEED_INCREMENT);
    
    if (time - lastMoveTimeRef.current > speed) {
      moveSnake();
      lastMoveTimeRef.current = time;
    }
    requestRef.current = requestAnimationFrame(animate);
  }, [moveSnake, score]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [animate]);

  return (
    <div ref={containerRef} className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-50 font-sans p-4">
      {/* 標題與分數 */}
      <div className="w-full max-w-4xl flex flex-col md:flex-row items-center justify-between mb-6 gap-4">
        <div className="flex flex-col">
          <h1 className="text-4xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
            NEON SNAKE
          </h1>
          <p className="text-slate-500 text-xs font-mono tracking-widest uppercase">Linear Movement Engine v1.0</p>
        </div>
        
        <div className="flex gap-8">
          <div className="flex flex-col items-center">
            <span className="text-slate-500 text-[10px] uppercase tracking-widest">Speed</span>
            <span className="text-2xl font-mono font-bold text-cyan-400">Lv.{Math.floor(score / 50) + 1}</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-slate-500 text-[10px] uppercase tracking-widest">Score</span>
            <span className="text-2xl font-mono font-bold text-emerald-400">{score.toString().padStart(4, '0')}</span>
          </div>
          <div className="flex flex-col items-center hidden sm:flex">
            <span className="text-slate-500 text-[10px] uppercase tracking-widest">High Score</span>
            <div className="flex items-center gap-1">
              <Trophy size={14} className="text-amber-400" />
              <span className="text-2xl font-mono font-bold text-amber-400">{highScore.toString().padStart(4, '0')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 遊戲區域 */}
      <div className="relative border-4 border-slate-800 rounded-xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
        <canvas
          ref={canvasRef}
          width={canvasSize.width}
          height={canvasSize.height}
          className="block"
        />

        {/* 遊戲結束 overlay */}
        {isGameOver && (
          <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-sm flex flex-col items-center justify-center animate-in fade-in zoom-in duration-300">
            <h2 className="text-6xl font-black text-rose-500 mb-2 italic tracking-tighter">GAME OVER</h2>
            <p className="text-slate-400 mb-8 font-mono">Mission Failed. Final Score: {score}</p>
            <button
              onClick={resetGame}
              className="group relative px-8 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-full transition-all duration-200 transform hover:scale-105 flex items-center gap-2"
            >
              <RefreshCcw size={20} className="group-hover:rotate-180 transition-transform duration-500" />
              TRY AGAIN
            </button>
          </div>
        )}

        {/* 遊戲開始/暫停 overlay */}
        {isPaused && !isGameOver && (
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px] flex flex-col items-center justify-center">
            <button
              onClick={() => setIsPaused(false)}
              className="w-24 h-24 bg-white/10 hover:bg-white/20 border border-white/20 rounded-full flex items-center justify-center transition-all duration-200 backdrop-blur-md group"
            >
              <Play size={48} className="text-white fill-white group-hover:scale-110 transition-transform" />
            </button>
            <p className="mt-4 text-white text-sm font-mono animate-pulse tracking-widest">PRESS PLAY TO START</p>
          </div>
        )}
      </div>

      {/* 操作提示 (桌面) */}
      <div className="hidden md:flex mt-8 gap-12 text-slate-500">
        <div className="flex items-center gap-2">
          <kbd className="px-2 py-1 bg-slate-800 rounded text-xs font-mono">Arrows</kbd>
          <span className="text-xs uppercase tracking-wider">Move</span>
        </div>
        <div className="flex items-center gap-2">
          <kbd className="px-2 py-1 bg-slate-800 rounded text-xs font-mono">Space</kbd>
          <span className="text-xs uppercase tracking-wider">Pause</span>
        </div>
      </div>

      {/* 手機控制器 (選用) */}
      <div className="flex md:hidden mt-8 grid grid-cols-3 gap-2">
        <div />
        <button onPointerDown={() => direction !== 'DOWN' && setNextDirection('UP')} className="w-14 h-14 bg-slate-800/50 rounded-xl flex items-center justify-center active:bg-emerald-500/20 active:border-emerald-500/50 border border-transparent">
          <ChevronUp />
        </button>
        <div />
        <button onPointerDown={() => direction !== 'RIGHT' && setNextDirection('LEFT')} className="w-14 h-14 bg-slate-800/50 rounded-xl flex items-center justify-center active:bg-emerald-500/20 active:border-emerald-500/50 border border-transparent">
          <ChevronLeft />
        </button>
        <button onPointerDown={() => setIsPaused(prev => !prev)} className="w-14 h-14 bg-slate-800/50 rounded-xl flex items-center justify-center active:bg-emerald-500/20 active:border-emerald-500/50 border border-transparent font-mono text-[10px]">
          {isPaused ? <Play size={16} /> : <Pause size={16} />}
        </button>
        <button onPointerDown={() => direction !== 'LEFT' && setNextDirection('RIGHT')} className="w-14 h-14 bg-slate-800/50 rounded-xl flex items-center justify-center active:bg-emerald-500/20 active:border-emerald-500/50 border border-transparent">
          <ChevronRight />
        </button>
        <div />
        <button onPointerDown={() => direction !== 'UP' && setNextDirection('DOWN')} className="w-14 h-14 bg-slate-800/50 rounded-xl flex items-center justify-center active:bg-emerald-500/20 active:border-emerald-500/50 border border-transparent">
          <ChevronDown />
        </button>
        <div />
      </div>
    </div>
  );
};

export default SnakeGame;

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion, AnimatePresence } from "motion/react";
import { useEffect, useRef, useState, useCallback, ReactNode } from "react";
import { 
  Trophy, 
  Play, 
  RotateCcw, 
  ChevronUp, 
  ChevronDown, 
  ChevronLeft, 
  ChevronRight,
  Pause,
  Settings2
} from "lucide-react";

// Game Constants
const GRID_SIZE = 20;
const INITIAL_SPEED = 150;
const SPEED_INCREMENT = 2;
const MIN_SPEED = 60;

type Point = { x: number; y: number };
type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }]);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Direction>("UP");
  const [nextDirection, setNextDirection] = useState<Direction>("UP");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameState, setGameState] = useState<"IDLE" | "PLAYING" | "PAUSED" | "GAME_OVER">("IDLE");
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  
  const gameLoopRef = useRef<number | null>(null);
  const lastUpdateTimeRef = useRef<number>(0);

  // Load high score
  useEffect(() => {
    const saved = localStorage.getItem("snake-high-score");
    if (saved) setHighScore(parseInt(saved, 10));
  }, []);

  // Save high score
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem("snake-high-score", score.toString());
    }
  }, [score, highScore]);

  const generateFood = useCallback((currentSnake: Point[]): Point => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // Ensure food doesn't spawn on snake
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake([{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }]);
    setFood(generateFood([{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }]));
    setDirection("UP");
    setNextDirection("UP");
    setScore(0);
    setSpeed(INITIAL_SPEED);
    setGameState("PLAYING");
  };

  const moveSnake = useCallback(() => {
    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = { ...head };

      // Update direction from queue
      setDirection(nextDirection);

      switch (nextDirection) {
        case "UP": newHead.y -= 1; break;
        case "DOWN": newHead.y += 1; break;
        case "LEFT": newHead.x -= 1; break;
        case "RIGHT": newHead.x += 1; break;
      }

      // Check collisions with walls
      if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
        setGameState("GAME_OVER");
        return prevSnake;
      }

      // Check self-collision
      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setGameState("GAME_OVER");
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        setFood(generateFood(newSnake));
        setSpeed(prev => Math.max(MIN_SPEED, prev - SPEED_INCREMENT));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [food, nextDirection, generateFood]);

  const gameLoop = useCallback((timestamp: number) => {
    if (gameState !== "PLAYING") return;

    if (!lastUpdateTimeRef.current) lastUpdateTimeRef.current = timestamp;
    const delta = timestamp - lastUpdateTimeRef.current;

    if (delta > speed) {
      moveSnake();
      lastUpdateTimeRef.current = timestamp;
    }

    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [gameState, speed, moveSnake]);

  useEffect(() => {
    if (gameState === "PLAYING") {
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    } else {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    }
    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [gameState, gameLoop]);

  // Input handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowUp": case "w": case "W":
          if (direction !== "DOWN") setNextDirection("UP");
          break;
        case "ArrowDown": case "s": case "S":
          if (direction !== "UP") setNextDirection("DOWN");
          break;
        case "ArrowLeft": case "a": case "A":
          if (direction !== "RIGHT") setNextDirection("LEFT");
          break;
        case "ArrowRight": case "d": case "D":
          if (direction !== "LEFT") setNextDirection("RIGHT");
          break;
        case " ":
          if (gameState === "PLAYING") setGameState("PAUSED");
          else if (gameState === "PAUSED") setGameState("PLAYING");
          else if (gameState === "IDLE" || gameState === "GAME_OVER") resetGame();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [direction, gameState]);

  // Rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cellSize = canvas.width / GRID_SIZE;

    // Clear board
    ctx.fillStyle = "#0c0a09"; // Stone 950
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Grid (Subtle)
    ctx.strokeStyle = "rgba(41, 37, 36, 0.5)"; // Stone 800
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(canvas.width, i * cellSize);
      ctx.stroke();
    }

    // Draw Food
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ef4444"; // Red 500
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(
      food.x * cellSize + cellSize / 2,
      food.y * cellSize + cellSize / 2,
      cellSize / 2.5,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Draw Snake
    ctx.shadowBlur = 10;
    ctx.shadowColor = "#22c55e"; // Green 500
    
    snake.forEach((segment, index) => {
      const isHead = index === 0;
      ctx.fillStyle = isHead ? "#22c55e" : "#16a34a"; // Green 500 vs Green 600
      
      // Rounded rectangles for snake body
      const padding = 2;
      const x = segment.x * cellSize + padding;
      const y = segment.y * cellSize + padding;
      const size = cellSize - padding * 2;
      const radius = isHead ? 6 : 4;

      ctx.beginPath();
      ctx.roundRect(x, y, size, size, radius);
      ctx.fill();

      // Eye for the head
      if (isHead) {
        ctx.fillStyle = "white";
        ctx.shadowBlur = 0;
        const eyeSize = 2;
        let eyeX1 = x + size / 4;
        let eyeY1 = y + size / 4;
        let eyeX2 = x + (size * 3) / 4;
        let eyeY2 = y + size / 4;

        if (direction === "DOWN") {
          eyeY1 = y + (size * 3) / 4;
          eyeY2 = y + (size * 3) / 4;
        } else if (direction === "LEFT") {
          eyeX1 = x + size / 4;
          eyeY2 = y + (size * 3) / 4;
          eyeX2 = x + size / 4;
        } else if (direction === "RIGHT") {
          eyeX1 = x + (size * 3) / 4;
          eyeY2 = y + (size * 3) / 4;
          eyeX2 = x + (size * 3) / 4;
        }

        ctx.beginPath();
        ctx.arc(eyeX1, eyeY1, eyeSize, 0, Math.PI * 2);
        ctx.arc(eyeX2, eyeY2, eyeSize, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Game Over Overlay (Static on Canvas)
    if (gameState === "GAME_OVER") {
      ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.shadowBlur = 0;
    }
  }, [snake, food, direction, gameState]);

  const handleMobileControl = (dir: Direction) => {
    if (gameState !== "PLAYING") return;
    switch (dir) {
      case "UP": if (direction !== "DOWN") setNextDirection("UP"); break;
      case "DOWN": if (direction !== "UP") setNextDirection("DOWN"); break;
      case "LEFT": if (direction !== "RIGHT") setNextDirection("LEFT"); break;
      case "RIGHT": if (direction !== "LEFT") setNextDirection("RIGHT"); break;
    }
  };

  return (
    <div className="min-h-screen bg-stone-950 text-white flex flex-col items-center justify-center p-4 font-sans select-none overflow-hidden">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-red-500/10 blur-[120px] rounded-full" />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex flex-col">
            <h1 className="text-3xl font-black tracking-tighter text-emerald-500 uppercase flex items-center gap-2">
              Neon Snake
            </h1>
            <div className="flex gap-4 mt-1 items-center">
              <div className="flex items-center gap-1.5 opacity-60">
                <Trophy size={14} className="text-amber-400" />
                <span className="text-xs font-mono font-medium">{highScore.toString().padStart(4, "0")}</span>
              </div>
              <div className="flex items-center gap-1.5 opacity-60">
                <Settings2 size={14} className="text-stone-400" />
                <span className="text-xs font-mono font-medium">{Math.round(1000 / speed)} UPS</span>
              </div>
            </div>
          </div>
          <div className="bg-stone-900/50 backdrop-blur-xl border border-white/5 rounded-2xl p-4 flex flex-col items-center min-w-[80px]">
            <span className="text-[10px] uppercase font-bold tracking-widest text-stone-500 mb-1 leading-none">Score</span>
            <span className="text-2xl font-mono font-black italic text-white leading-none">
              {score.toString().padStart(3, "0")}
            </span>
          </div>
        </div>

        {/* Game Area */}
        <div className="relative aspect-square w-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-black">
          <canvas
            ref={canvasRef}
            width={400}
            height={400}
            className="w-full h-full block"
          />

          <AnimatePresence>
            {gameState === "IDLE" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm p-6 text-center"
              >
                <motion.div
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                >
                  <Play size={48} className="text-emerald-500 mb-4" />
                </motion.div>
                <h2 className="text-2xl font-black mb-2 uppercase tracking-tight">Ready to Hunt?</h2>
                <p className="text-sm text-stone-400 mb-8 max-w-[200px]">
                  Use Arrow keys or WASD to control your snake.
                </p>
                <button
                  id="start-btn"
                  onClick={resetGame}
                  className="px-8 py-3 bg-emerald-500 text-black font-black rounded-full uppercase tracking-wider hover:bg-emerald-400 transition-colors shadow-lg shadow-emerald-500/20"
                >
                  Start Game
                </button>
              </motion.div>
            )}

            {gameState === "PAUSED" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm"
              >
                <div className="flex flex-col items-center">
                  <Pause size={48} className="text-amber-400 mb-4" />
                  <h2 className="text-2xl font-black mb-6 uppercase tracking-tight">Paused</h2>
                  <button
                    id="resume-btn"
                    onClick={() => setGameState("PLAYING")}
                    className="px-8 py-3 bg-white text-black font-black rounded-full uppercase tracking-wider hover:bg-stone-200 transition-colors"
                  >
                    Resume
                  </button>
                </div>
              </motion.div>
            )}

            {gameState === "GAME_OVER" && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center"
              >
                <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mb-4">
                  <RotateCcw size={32} className="text-red-500" />
                </div>
                <h2 className="text-3xl font-black mb-1 uppercase tracking-tighter text-red-500">Game Over</h2>
                <div className="mb-8">
                  <p className="text-5xl font-black font-mono italic mb-1">{score}</p>
                  <p className="text-xs uppercase tracking-widest text-stone-500 font-bold">Total Score</p>
                </div>
                <button
                  id="restart-btn"
                  onClick={resetGame}
                  className="px-8 py-3 bg-red-500 text-white font-black rounded-full uppercase tracking-wider hover:bg-red-400 transition-colors shadow-lg shadow-red-500/20"
                >
                  Try Again
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Controls - Mobile Only / Display */}
        <div className="mt-8 flex flex-col gap-6">
          <div className="flex justify-between items-center sm:hidden">
             <div className="grid grid-cols-3 gap-2">
                <div />
                <ControlBtn id="up" onClick={() => handleMobileControl("UP")} icon={<ChevronUp size={24} />} />
                <div />
                <ControlBtn id="left" onClick={() => handleMobileControl("LEFT")} icon={<ChevronLeft size={24} />} />
                <ControlBtn id="down" onClick={() => handleMobileControl("DOWN")} icon={<ChevronDown size={24} />} />
                <ControlBtn id="right" onClick={() => handleMobileControl("RIGHT")} icon={<ChevronRight size={24} />} />
             </div>
             
             <div className="flex flex-col gap-2">
                <button 
                  id="pause-toggle-btn"
                  onClick={() => {
                    if (gameState === "PLAYING") setGameState("PAUSED");
                    else if (gameState === "PAUSED") setGameState("PLAYING");
                  }}
                  className="w-14 h-14 rounded-2xl bg-stone-900 flex items-center justify-center border border-white/5 active:bg-stone-800 transition-colors"
                >
                  {gameState === "PAUSED" ? <Play size={24} className="text-emerald-500" /> : <Pause size={24} className="text-amber-500" />}
                </button>
             </div>
          </div>

          <div className="hidden sm:flex justify-center flex-col items-center gap-2 opacity-30">
            <div className="flex gap-2">
                <div className="px-3 py-1.5 rounded-lg border border-white/20 text-[10px] uppercase font-bold tracking-widest">WASD</div>
                <div className="px-3 py-1.5 rounded-lg border border-white/20 text-[10px] uppercase font-bold tracking-widest">Arrows</div>
                <div className="px-3 py-1.5 rounded-lg border border-white/20 text-[10px] uppercase font-bold tracking-widest">Space</div>
            </div>
            <p className="text-[10px] uppercase font-bold tracking-wider">Keyboard Controls</p>
          </div>
        </div>
      </div>

      <footer className="fixed bottom-6 text-[10px] uppercase font-bold tracking-[0.2em] text-stone-600">
        Precision • Instinct • Survival
      </footer>
    </div>
  );
}

function ControlBtn({ icon, onClick, id }: { icon: ReactNode; onClick: () => void; id: string }) {
  return (
    <button
      id={`control-${id}`}
      onClick={onClick}
      className="w-14 h-14 rounded-2xl bg-stone-900 flex items-center justify-center border border-white/5 active:bg-stone-800 active:scale-95 transition-all shadow-sm"
    >
      {icon}
    </button>
  );
}

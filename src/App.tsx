import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Chess } from 'chess.js';
import { getBestMove } from './chessEngine';
import { 
  RotateCcw, 
  ChevronLeft, 
  Trophy, 
  History, 
  User,
  Cpu
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Constants & Types ---

const PIECE_SVGS: Record<string, React.ReactNode> = {
  wP: <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a1 1 0 0 1 1 1v1H9V8a1 1 0 0 1 1-1h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2M9 11h6l1 2H8l1-2m0 4h6v2H9v-2m-2 4h10v1H7v-1z" fill="currentColor" />,
  wN: <path d="M19 3v2c0 3.5-2.5 7-6 8.5V17h4v2H7v-2h4v-3.5c-3.5-1.5-6-5-6-8.5V3h14m-4 4a1 1 0 0 0-1-1 1 1 0 0 0-1 1 1 1 0 0 0 1 1 1 1 0 0 0 1-1z" fill="currentColor" />,
  wB: <path d="M12 2a3 3 0 0 1 3 3c0 1.1-.6 2.1-1.5 2.6L15 11H9l1.5-3.4C9.6 7.1 9 6.1 9 5a3 3 0 0 1 3-3M9 13h6l1 2H8l1-2m0 4h6v2H9v-2m-2 4h10v1H7v-1z" fill="currentColor" />,
  wR: <path d="M5 3h2v2h2V3h2v2h2V3h2v2h2V3h2v4H5V3m2 6h10v2H7V9m1 4h8v4H8v-4m-3 6h14v1H5v-1z" fill="currentColor" />,
  wQ: <path d="M12 2a1 1 0 0 1 1 1 1 1 0 0 1-1 1 1 1 0 0 1-1-1 1 1 0 0 1 1-1M5 7l2 1 1-3 2 3 2-4 2 4 2-3 1 3 2-1v2H5V7m2 4h10l1 2H6l1-2m1 4h8v2H8v-2m-3 4h14v1H5v-1z" fill="currentColor" />,
  wK: <path d="M12 2v2m-2-2h4M7 7l1-2h2l1 2h2l1-2h2l1 2v2H7V7m2 4h6l1 2H8l1-2m0 4h6v2H9v-2m-4 4h14v1H5v-1z" fill="currentColor" />,
  bP: <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a1 1 0 0 1 1 1v1H9V8a1 1 0 0 1 1-1h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2M9 11h6l1 2H8l1-2m0 4h6v2H9v-2m-2 4h10v1H7v-1z" fill="currentColor" />,
  bN: <path d="M19 3v2c0 3.5-2.5 7-6 8.5V17h4v2H7v-2h4v-3.5c-3.5-1.5-6-5-6-8.5V3h14m-4 4a1 1 0 0 0-1-1 1 1 0 0 0-1 1 1 1 0 0 0 1 1 1 1 0 0 0 1-1z" fill="currentColor" />,
  bB: <path d="M12 2a3 3 0 0 1 3 3c0 1.1-.6 2.1-1.5 2.6L15 11H9l1.5-3.4C9.6 7.1 9 6.1 9 5a3 3 0 0 1 3-3M9 13h6l1 2H8l1-2m0 4h6v2H9v-2m-2 4h10v1H7v-1z" fill="currentColor" />,
  bR: <path d="M5 3h2v2h2V3h2v2h2V3h2v2h2V3h2v4H5V3m2 6h10v2H7V9m1 4h8v4H8v-4m-3 6h14v1H5v-1z" fill="currentColor" />,
  bQ: <path d="M12 2a1 1 0 0 1 1 1 1 1 0 0 1-1 1 1 1 0 0 1-1-1 1 1 0 0 1 1-1M5 7l2 1 1-3 2 3 2-4 2 4 2-3 1 3 2-1v2H5V7m2 4h10l1 2H6l1-2m1 4h8v2H8v-2m-3 4h14v1H5v-1z" fill="currentColor" />,
  bK: <path d="M12 2v2m-2-2h4M7 7l1-2h2l1 2h2l1-2h2l1 2v2H7V7m2 4h6l1 2H8l1-2m0 4h6v2H9v-2m-4 4h14v1H5v-1z" fill="currentColor" />,
};

const Piece = ({ type, color }: { type: string; color: string }) => {
  const key = `${color}${type.toUpperCase()}`;
  return (
    <svg 
      viewBox="0 0 24 24" 
      className={cn(
        "w-full h-full drop-shadow-md transition-transform duration-200 hover:scale-110",
        color === 'w' ? "text-white stroke-black stroke-[0.5px]" : "text-neutral-900 stroke-white/20 stroke-[0.5px]"
      )}
    >
      {PIECE_SVGS[key]}
    </svg>
  );
};

// --- Main Component ---

export default function App() {
  const [game, setGame] = useState(new Chess());
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [gameOver, setGameOver] = useState<{ winner: string | null; reason: string } | null>(null);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [difficulty, setDifficulty] = useState(3);
  const historyEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    historyEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [moveHistory]);

  const makeMove = useCallback((move: string | { from: string; to: string; promotion?: string }) => {
    try {
      const result = game.move(move);
      if (result) {
        setGame(new Chess(game.fen()));
        setMoveHistory(prev => [...prev, result.san]);
        return true;
      }
    } catch (e) {
      return false;
    }
    return false;
  }, [game]);

  const onSquareClick = (square: string) => {
    if (gameOver || isAiThinking) return;

    if (selectedSquare) {
      if (selectedSquare === square) {
        setSelectedSquare(null);
        return;
      }

      const move = makeMove({
        from: selectedSquare,
        to: square,
        promotion: 'q',
      });

      if (move) {
        setSelectedSquare(null);
        if (!game.isGameOver()) {
          setIsAiThinking(true);
        }
      } else {
        const piece = game.get(square as any);
        if (piece && piece.color === game.turn()) {
          setSelectedSquare(square);
        } else {
          setSelectedSquare(null);
        }
      }
    } else {
      const piece = game.get(square as any);
      if (piece && piece.color === game.turn()) {
        setSelectedSquare(square);
      }
    }
  };

  useEffect(() => {
    if (isAiThinking && !game.isGameOver()) {
      const timer = setTimeout(() => {
        const bestMove = getBestMove(game, difficulty);
        if (bestMove) {
          makeMove(bestMove);
        }
        setIsAiThinking(false);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isAiThinking, game, makeMove, difficulty]);

  useEffect(() => {
    if (game.isGameOver()) {
      let reason = "";
      let winner = null;

      if (game.isCheckmate()) {
        reason = "Checkmate";
        winner = game.turn() === 'w' ? "Black" : "White";
      } else if (game.isDraw()) {
        reason = "Draw";
      } else if (game.isStalemate()) {
        reason = "Stalemate";
      } else if (game.isThreefoldRepetition()) {
        reason = "Threefold Repetition";
      }

      setGameOver({ winner, reason });
    }
  }, [game]);

  const resetGame = () => {
    const newGame = new Chess();
    setGame(newGame);
    setMoveHistory([]);
    setSelectedSquare(null);
    setGameOver(null);
    setIsAiThinking(false);
  };

  const undoMove = () => {
    game.undo();
    game.undo();
    setGame(new Chess(game.fen()));
    setMoveHistory(prev => prev.slice(0, -2));
    setSelectedSquare(null);
    setGameOver(null);
  };

  const board = game.board();
  const validMoves = selectedSquare ? game.moves({ square: selectedSquare as any, verbose: true }) : [];
  const validSquares = validMoves.map(m => m.to);

  return (
    <div className="min-h-screen bg-[#1a1a1a] text-stone-200 font-sans flex flex-col lg:flex-row overflow-hidden">
      <aside className="w-full lg:w-80 bg-[#121212] border-r border-white/5 flex flex-col shrink-0">
        <div className="p-6 border-b border-white/5">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-amber-600 rounded-lg flex items-center justify-center shadow-lg shadow-amber-900/20">
              <Trophy className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">Grandmaster</h1>
              <p className="text-xs text-stone-500 uppercase tracking-widest font-semibold">Chess Engine v1.0</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-stone-500 uppercase tracking-wider px-2">
              <History className="w-3 h-3" />
              Move History
            </div>
            <div className="grid grid-cols-2 gap-1">
              {moveHistory.length === 0 && (
                <div className="col-span-2 py-8 text-center text-stone-600 italic text-sm">
                  No moves yet...
                </div>
              )}
              {Array.from({ length: Math.ceil(moveHistory.length / 2) }).map((_, i) => (
                <React.Fragment key={i}>
                  <div className="bg-white/5 rounded p-2 text-sm flex justify-between items-center border border-white/5">
                    <span className="text-stone-500 font-mono text-xs">{i + 1}.</span>
                    <span className="font-medium text-stone-200">{moveHistory[i * 2]}</span>
                  </div>
                  {moveHistory[i * 2 + 1] && (
                    <div className="bg-white/5 rounded p-2 text-sm flex justify-between items-center border border-white/5">
                      <span className="text-stone-500 font-mono text-xs"></span>
                      <span className="font-medium text-stone-200">{moveHistory[i * 2 + 1]}</span>
                    </div>
                  )}
                </React.Fragment>
              ))}
              <div ref={historyEndRef} />
            </div>
          </div>
        </div>

        <div className="p-4 bg-black/20 border-t border-white/5 space-y-3">
          <div className="flex items-center justify-between text-sm px-2">
            <span className="text-stone-500">Difficulty</span>
            <select 
              value={difficulty} 
              onChange={(e) => setDifficulty(Number(e.target.value))}
              className="bg-stone-800 border-none rounded px-2 py-1 text-xs focus:ring-1 focus:ring-amber-500 outline-none"
            >
              <option value={1}>Beginner (D1)</option>
              <option value={2}>Intermediate (D2)</option>
              <option value={3}>Advanced (D3)</option>
            </select>
          </div>
          <button 
            onClick={resetGame}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-stone-800 hover:bg-stone-700 transition-colors rounded-lg text-sm font-semibold border border-white/5"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Game
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col items-center justify-center p-4 lg:p-8 relative overflow-hidden bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-stone-800 to-[#1a1a1a]">
        <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] border border-white rounded-full" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border border-white rounded-full" />
        </div>

        <div className="w-full max-w-[600px] flex justify-between items-center mb-6 px-2">
          <div className={cn(
            "flex items-center gap-3 transition-opacity",
            game.turn() === 'b' ? "opacity-100" : "opacity-40"
          )}>
            <div className="w-10 h-10 rounded-full bg-stone-900 border border-white/10 flex items-center justify-center">
              <Cpu className="w-5 h-5 text-stone-400" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-stone-500">Opponent</p>
              <p className="text-sm font-semibold text-white">AI Engine {isAiThinking && "..."}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="px-3 py-1 bg-black/40 rounded-full border border-white/5 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-500">
              {game.turn() === 'w' ? "White's Turn" : "Black's Turn"}
            </div>
          </div>

          <div className={cn(
            "flex items-center gap-3 text-right transition-opacity",
            game.turn() === 'w' ? "opacity-100" : "opacity-40"
          )}>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-stone-500">Player</p>
              <p className="text-sm font-semibold text-white">You</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-white border border-black/10 flex items-center justify-center">
              <User className="w-5 h-5 text-stone-900" />
            </div>
          </div>
        </div>

        <div className="relative group">
          <div className="absolute -inset-4 bg-stone-900 rounded-xl shadow-2xl border border-white/5" />
          
          <div className="relative grid grid-cols-8 grid-rows-8 w-full max-w-[min(85vw,600px)] aspect-square border-4 border-stone-800 shadow-inner overflow-hidden rounded-sm">
            {board.map((row, i) => 
              row.map((piece, j) => {
                const square = `${String.fromCharCode(97 + j)}${8 - i}`;
                const isDark = (i + j) % 2 === 1;
                const isSelected = selectedSquare === square;
                const isValidMove = validSquares.includes(square);

                return (
                  <div 
                    key={square}
                    onClick={() => onSquareClick(square)}
                    className={cn(
                      "relative flex items-center justify-center cursor-pointer select-none",
                      isDark ? "bg-[#b58863]" : "bg-[#f0d9b5]",
                      isSelected && "ring-4 ring-inset ring-amber-400/60 z-10",
                      isValidMove && "after:content-[''] after:absolute after:w-3 after:h-3 after:bg-black/20 after:rounded-full"
                    )}
                  >
                    {j === 0 && (
                      <span className={cn(
                        "absolute top-0.5 left-0.5 text-[10px] font-bold",
                        isDark ? "text-[#f0d9b5]" : "text-[#b58863]"
                      )}>
                        {8 - i}
                      </span>
                    )}
                    {i === 7 && (
                      <span className={cn(
                        "absolute bottom-0.5 right-0.5 text-[10px] font-bold",
                        isDark ? "text-[#f0d9b5]" : "text-[#b58863]"
                      )}>
                        {String.fromCharCode(97 + j)}
                      </span>
                    )}

                    {piece && (
                      <div className="w-[85%] h-[85%]">
                        <Piece type={piece.type} color={piece.color} />
                      </div>
                    )}

                    {isValidMove && piece && (
                      <div className="absolute inset-0 border-4 border-black/10 rounded-full m-1" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="mt-8 flex gap-4">
          <button 
            onClick={undoMove}
            disabled={moveHistory.length < 2 || isAiThinking}
            className="flex items-center gap-2 px-6 py-2 bg-stone-800 hover:bg-stone-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors rounded-full text-sm font-semibold border border-white/5"
          >
            <ChevronLeft className="w-4 h-4" />
            Undo
          </button>
          <div className="px-6 py-2 bg-stone-900/50 rounded-full border border-white/5 flex items-center gap-3">
            <div className={cn(
              "w-2 h-2 rounded-full",
              game.inCheck() ? "bg-red-500 animate-pulse" : "bg-emerald-500"
            )} />
            <span className="text-xs font-bold uppercase tracking-widest text-stone-400">
              {game.inCheck() ? "Check!" : "Status: Active"}
            </span>
          </div>
        </div>
      </main>

      {gameOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-stone-900 border border-white/10 rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl">
            <div className="w-20 h-20 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Trophy className="w-10 h-10 text-amber-500" />
            </div>
            <h2 className="text-3xl font-bold text-white mb-2">Game Over</h2>
            <p className="text-stone-400 mb-6">
              {gameOver.winner ? (
                <>
                  <span className="text-white font-bold">{gameOver.winner}</span> wins by {gameOver.reason}!
                </>
              ) : (
                <>The game ended in a <span className="text-white font-bold">{gameOver.reason}</span>.</>
              )}
            </p>
            <button 
              onClick={resetGame}
              className="w-full py-3 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl transition-colors shadow-lg shadow-amber-900/40"
            >
              Play Again
            </button>
          </div>
        </div>
      )}

      {isAiThinking && (
        <div className="fixed bottom-8 right-8 z-40 flex items-center gap-3 px-4 py-2 bg-stone-900 border border-white/10 rounded-full shadow-xl">
          <div className="w-2 h-2 bg-amber-500 rounded-full animate-bounce" />
          <div className="w-2 h-2 bg-amber-500 rounded-full animate-bounce [animation-delay:0.2s]" />
          <div className="w-2 h-2 bg-amber-500 rounded-full animate-bounce [animation-delay:0.4s]" />
          <span className="text-xs font-bold uppercase tracking-widest text-stone-300">AI is thinking</span>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}} />
    </div>
  );
}

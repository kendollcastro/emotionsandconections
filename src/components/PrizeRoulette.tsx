import { useState, useRef } from 'react';
import { Gift, Sparkles, Star } from 'lucide-react';

interface PrizeItem {
    id: number;
    label: string;
    color: string;
}

interface PrizeRouletteProps {
    onComplete: (prize: string) => void;
    prizes?: PrizeItem[];
}

// Using very vibrant, striking colors that still look good and clean
const DEFAULT_PRIZES: PrizeItem[] = [
    { id: 1, label: '10% OFF', color: '#FF3366' },      // Vibrant Coral/Pink
    { id: 2, label: 'Free Coffee', color: '#00C2FF' },  // Bright Cyan
    { id: 3, label: 'No Prize', color: '#8b5cf6' },     // Vibrant Violet
    { id: 4, label: '15% OFF', color: '#00E676' },      // Bright Green
    { id: 5, label: 'Free Dessert', color: '#FFD700' }, // Brilliant Gold
    { id: 6, label: 'No Prize', color: '#FF6D00' },     // Bright Orange
];

export default function PrizeRoulette({ onComplete, prizes }: PrizeRouletteProps) {
    const activePrizes = prizes || DEFAULT_PRIZES;
    const [isSpinning, setIsSpinning] = useState(false);
    const [rotation, setRotation] = useState(0);
    const [wonPrize, setWonPrize] = useState<string | null>(null);
    const wheelRef = useRef<HTMLDivElement>(null);

    const spinWheel = () => {
        if (isSpinning || wonPrize) return;
        setIsSpinning(true);

        const sliceAngle = 360 / activePrizes.length;

        // Randomly determine winning index (0 to length - 1)
        const winningIndex = Math.floor(Math.random() * activePrizes.length);

        // Calculate the base degree needed to land on that index
        // To land on index, that index needs to point UP (0 degrees).
        // If we rotate exactly, it lands on the boundary. Add half a slice to land in the middle.
        const stopAngle = (activePrizes.length - winningIndex) * sliceAngle - (sliceAngle / 2);

        // Add random extra spins (between 5 and 10 full rotations)
        const extraRotations = (Math.floor(Math.random() * 5) + 5) * 360;

        const targetRotation = rotation + extraRotations + stopAngle - (rotation % 360);

        setRotation(targetRotation);

        // Wait for the CSS transition to finish (e.g., 5 seconds)
        setTimeout(() => {
            setIsSpinning(false);
            const prizeLabel = activePrizes[winningIndex].label;
            setWonPrize(prizeLabel);

            // Give user time to see the prize before triggering completion
            setTimeout(() => {
                onComplete(prizeLabel);
            }, 3000);
        }, 5000);
    };

    return (
        <div className="flex flex-col items-center justify-center p-6 bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-100 dark:border-slate-800 max-w-sm mx-auto animate-in fade-in slide-in-from-bottom-8 relative overflow-hidden">
            {/* Subtle colorful background radial gradient specific to the kiosk container */}
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-100/50 via-white to-white dark:from-blue-900/20 dark:via-slate-900 dark:to-slate-900 -z-10 pointer-events-none"></div>

            <div className="text-center mb-6 z-10">
                <h2 className="text-3xl font-black flex items-center justify-center gap-2 bg-clip-text text-transparent bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 animate-gradient-x drop-shadow-sm pb-1">
                    <Sparkles className="text-blue-500 animate-pulse" size={24} />
                    Spin & Win!
                    <Sparkles className="text-pink-500 animate-pulse" size={24} />
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm mt-1 font-medium">
                    Thanks for your feedback. Spin the wheel for a chance to win an epic reward!
                </p>
            </div>

            {/* Wheel Container */}
            <div className="relative w-72 h-72 mb-8 z-10">
                {/* Pointer Arrow */}
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[24px] border-t-slate-800 dark:border-t-slate-100 z-30 drop-shadow-[0_4px_4px_rgba(0,0,0,0.25)]"></div>
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-white dark:border-t-slate-900 z-30"></div>

                {/* The Wheel */}
                <div
                    ref={wheelRef}
                    className="w-full h-full rounded-full border-[6px] border-white dark:border-slate-800 shadow-[0_10px_30px_rgba(0,0,0,0.15),inset_0_4px_10px_rgba(0,0,0,0.2)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.5),inset_0_4px_10px_rgba(0,0,0,0.5)] overflow-hidden relative transition-transform ring-4 ring-blue-500/20 ring-offset-2 ring-offset-white dark:ring-offset-slate-900"
                    style={{
                        transform: `rotate(${rotation}deg)`,
                        transitionDuration: isSpinning ? '5000ms' : '0ms',
                        transitionTimingFunction: 'cubic-bezier(0.15, 0.85, 0.25, 1)',
                        // Fallback conic gradient if SVG is complex
                        background: `conic-gradient(
                            ${activePrizes.length > 0 ? activePrizes.map((p, i) => `${p.color} ${i * (360 / activePrizes.length)}deg ${(i + 1) * (360 / activePrizes.length)}deg`).join(', ') : 'transparent'}
                        )`
                    }}
                >
                    {/* CSS Labels (Positioned on top of the conic gradient slices) */}
                    {activePrizes.map((prize, idx) => {
                        const sliceAngle = 360 / activePrizes.length;
                        // The text needs to sit in the exact middle of the slice's angular region.
                        // Since conic-gradient starts at 0deg (top vertical line) and goes clockwise...
                        // The i-th slice spans from (i * sliceAngle) to ((i + 1) * sliceAngle).
                        // Its midpoint is therefore:
                        const midAngle = (idx * sliceAngle) + (sliceAngle / 2);

                        return (
                            <div
                                key={prize.id}
                                className="absolute top-1/2 left-1/2 -mt-3 w-32 h-6 flex items-center justify-end pr-5 opacity-90"
                                style={{
                                    // Origin is left-center (the exact center of the wheel)
                                    transformOrigin: 'left center',
                                    // Rotate to the slice midpoint, then rotate an extra -90deg so it reads outward
                                    // Wait, if 0 degrees is straight UP, CSS transform rotate(0) is horizontally pointing RIGHT.
                                    // Conic-gradient 0deg points UP. CSS rotate 0deg points RIGHT.
                                    // To make them align, subtract 90 from midAngle.
                                    transform: `rotate(${midAngle - 90}deg)`
                                }}
                            >
                                <span
                                    className="text-white font-black text-[11px] uppercase tracking-wider drop-shadow-md truncate"
                                    style={{
                                        // If the text is on the left side of the wheel (90 to 270 deg from UP), it will be upside down. 
                                        // We flip the text itself to make it readable.
                                        transform: midAngle > 180 ? 'rotate(180deg)' : 'none',
                                    }}
                                >
                                    {prize.label}
                                </span>
                            </div>
                        );
                    })}

                    {/* Center Knob */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-white dark:bg-slate-800 rounded-full border-4 border-slate-100 dark:border-slate-700 shadow-md z-10 flex items-center justify-center">
                        <div className="w-3 h-3 bg-blue-500 rounded-full shadow-inner"></div>
                    </div>
                </div>
            </div>

            {/* Legend */}
            <div className="w-full mb-6 z-10">
                <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3 text-center">Available Prizes</p>
                <div className="flex flex-wrap justify-center gap-2">
                    {activePrizes.map(p => (
                        <div key={p.id} className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-700/50 shadow-sm transition-transform hover:scale-105">
                            <span className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: p.color }}></span>
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{p.label}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Controls & Status */}
            <div className="w-full z-10 relative">
                {!wonPrize ? (
                    <button
                        onClick={spinWheel}
                        disabled={isSpinning}
                        className={`w-full py-4 text-white font-bold rounded-2xl transition-all flex items-center justify-center gap-2 text-lg uppercase tracking-wide
                        ${isSpinning
                                ? 'bg-slate-400 dark:bg-slate-700 scale-95 opacity-50 cursor-not-allowed'
                                : 'bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 hover:from-blue-600 hover:via-indigo-600 hover:to-purple-600 shadow-lg shadow-blue-500/40 hover:shadow-indigo-500/50 active:scale-95 animate-pulse'
                            }`}
                    >
                        <Star size={24} className={`${!isSpinning && 'animate-spin-slow'}`} style={{ animationDuration: '3s' }} />
                        {isSpinning ? 'SPINNING...' : 'TAP TO SPIN!'}
                    </button>
                ) : (
                    <div className="w-full text-center p-5 bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-900/30 dark:to-emerald-800/30 border-2 border-green-200 dark:border-green-700/50 rounded-2xl animate-in zoom-in-95 duration-300 shadow-lg shadow-green-500/10">
                        <Gift className="mx-auto text-green-500 dark:text-green-400 mb-2 animate-bounce" size={32} />
                        <p className="text-green-800 dark:text-green-300 font-black text-xl mb-1 uppercase tracking-wide">
                            {wonPrize === 'No Prize' ? 'Better luck next time!' : `YOU WON: ${wonPrize}!`}
                        </p>
                        {wonPrize !== 'No Prize' && (
                            <p className="text-green-600 dark:text-green-400 text-sm font-medium">Please screenshot this to claim.</p>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

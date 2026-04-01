import type { ComponentType } from 'react';
import { motion } from 'framer-motion';

type EmojiButtonProps = {
    icon: ComponentType<any>;
    label: string;
    sublabel?: string;
    onClick: () => void;
    colorClass?: string; // Kept for compatibility but not strictly needed for backgrounds anymore
    animationType?: 'bounce' | 'float' | 'wiggle' | 'pulse';
    delay?: number;
};

export default function EmojiButton({ icon: Icon, label, sublabel, onClick, colorClass, animationType, delay = 0 }: EmojiButtonProps) {

    // Personality animations for each feeling state
    const getIdleAnimation = () => {
        switch (animationType) {
            case 'bounce': // Happy/Excellent - energetic
                return {
                    animate: { y: [0, -12, 0] },
                    transition: { duration: 1.5, repeat: Infinity, ease: "easeInOut" as const, delay }
                };
            case 'float': // Good - relaxed
                return {
                    animate: { y: [0, -6, 0] },
                    transition: { duration: 2.5, repeat: Infinity, ease: "easeInOut" as const, delay }
                };
            case 'wiggle': // Average - unsure
                return {
                    animate: { rotate: [0, -5, 5, -5, 5, 0] },
                    transition: { duration: 3.5, repeat: Infinity, ease: "easeInOut" as const, delay, repeatDelay: 1.5 }
                };
            case 'pulse': // Bad - heavy/breathing
                return {
                    animate: { scale: [1, 1.05, 1] },
                    transition: { duration: 2.5, repeat: Infinity, ease: "easeInOut" as const, delay }
                };
            default:
                return { animate: {}, transition: {} };
        }
    };

    const idle = getIdleAnimation();

    return (
        <motion.button
            onClick={onClick}
            className="flex flex-col items-center justify-center gap-6 w-full focus:outline-none"
            whileHover={{ scale: 1.15, y: -10 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
        >
            <motion.div
                className="flex items-center justify-center filter drop-shadow-lg"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, type: 'spring', delay: delay * 0.2 }}
            >
                <motion.div animate={idle.animate} transition={idle.transition}>
                    <Icon className={colorClass} />
                </motion.div>
            </motion.div>

            <div className="flex flex-col items-center gap-1">
                <span className="block text-2xl md:text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight transition-colors">
                    {label}
                </span>
                {sublabel && (
                    <span className="block text-sm md:text-base font-bold text-slate-400 dark:text-slate-500 tracking-wide transition-colors">
                        {sublabel}
                    </span>
                )}
            </div>
        </motion.button>
    );
}

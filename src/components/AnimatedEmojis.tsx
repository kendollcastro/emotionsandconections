import { motion } from 'framer-motion';

type EmojiProps = {
    size?: number;
    className?: string;
};

export const AnimatedExcellent = ({ size = 140, className = "" }: EmojiProps) => (
    <motion.svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        className={className}
    >
        {/* Face circle */}
        <circle cx="12" cy="12" r="11" fill="#10b981" stroke="#059669" strokeWidth="1" />
        {/* Left Eye */}
        <motion.circle cx="8.5" cy="9" r="1.5" fill="white" stroke="none"
            animate={{ scaleY: [1, 0.1, 1, 1, 1, 1] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", times: [0, 0.05, 0.1, 1] }}
        />
        {/* Right Eye */}
        <motion.circle cx="15.5" cy="9" r="1.5" fill="white" stroke="none"
            animate={{ scaleY: [1, 0.1, 1, 1, 1, 1] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", times: [0, 0.05, 0.1, 1] }}
        />
        {/* Big Smile */}
        <motion.path
            d="M7 13s2 3.5 5 3.5 5-3.5 5-3.5"
            fill="none"
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
            animate={{ d: ["M7 13s2 3.5 5 3.5 5-3.5 5-3.5", "M6.5 12.5s2.5 4.5 5.5 4.5 5.5-4.5 5.5-4.5", "M7 13s2 3.5 5 3.5 5-3.5 5-3.5"] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        />
    </motion.svg>
);

export const AnimatedGood = ({ size = 140, className = "" }: EmojiProps) => (
    <motion.svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        className={className}
    >
        {/* Face circle */}
        <circle cx="12" cy="12" r="11" fill="#3b82f6" stroke="#2563eb" strokeWidth="1" />
        {/* Left Eye */}
        <motion.circle cx="9" cy="9" r="1.2" fill="white" stroke="none"
            animate={{ scaleY: [1, 0.1, 1, 1, 1, 1] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", times: [0, 0.05, 0.1, 1], delay: 1 }}
        />
        {/* Right Eye */}
        <motion.circle cx="15" cy="9" r="1.2" fill="white" stroke="none"
            animate={{ scaleY: [1, 0.1, 1, 1, 1, 1] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", times: [0, 0.05, 0.1, 1], delay: 1 }}
        />
        {/* Smile */}
        <motion.path
            d="M8 14s1.5 2 4 2 4-2 4-2"
            fill="none"
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
            animate={{ d: ["M8 14s1.5 2 4 2 4-2 4-2", "M7.5 13.5s2 2.5 4.5 2.5 4.5-2.5 4.5-2.5", "M8 14s1.5 2 4 2 4-2 4-2"] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
        />
    </motion.svg>
);

export const AnimatedAverage = ({ size = 140, className = "" }: EmojiProps) => (
    <motion.svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        className={className}
    >
        {/* Face circle */}
        <circle cx="12" cy="12" r="11" fill="#f59e0b" stroke="#d97706" strokeWidth="1" />
        {/* Left Eye */}
        <motion.circle cx="9" cy="9" r="1.2" fill="white" stroke="none"
            animate={{ scaleY: [1, 0.1, 1, 1, 1, 1] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", times: [0, 0.05, 0.1, 1], delay: 0.5 }}
        />
        {/* Right Eye */}
        <motion.circle cx="15" cy="9" r="1.2" fill="white" stroke="none"
            animate={{ scaleY: [1, 0.1, 1, 1, 1, 1] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", times: [0, 0.05, 0.1, 1], delay: 0.5 }}
        />
        {/* Neutral mouth */}
        <motion.line
            x1="8" y1="15" x2="16" y2="15"
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
            animate={{ y1: [15, 14.5, 15], y2: [15, 15.5, 15] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        />
    </motion.svg>
);

export const AnimatedBad = ({ size = 140, className = "" }: EmojiProps) => (
    <motion.svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        className={className}
    >
        {/* Face circle */}
        <circle cx="12" cy="12" r="11" fill="#f43f5e" stroke="#e11d48" strokeWidth="1" />
        {/* Left Eye */}
        <motion.circle cx="9" cy="9" r="1.2" fill="white" stroke="none"
            animate={{ scaleY: [1, 0.1, 1, 1, 1, 1] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut", times: [0, 0.05, 0.1, 1], delay: 1.5 }}
        />
        {/* Right Eye */}
        <motion.circle cx="15" cy="9" r="1.2" fill="white" stroke="none"
            animate={{ scaleY: [1, 0.1, 1, 1, 1, 1] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut", times: [0, 0.05, 0.1, 1], delay: 1.5 }}
        />
        {/* Frown */}
        <motion.path
            d="M8 16s1.5-2 4-2 4 2 4 2"
            fill="none"
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
            animate={{ d: ["M8 16s1.5-2 4-2 4 2 4 2", "M7.5 16.5s2-3 4.5-3 4.5 3 4.5 3", "M8 16s1.5-2 4-2 4 2 4 2"] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
    </motion.svg>
);

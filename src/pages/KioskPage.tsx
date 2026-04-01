import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import EmojiButton from '../components/EmojiButton';
import { AnimatedExcellent, AnimatedGood, AnimatedAverage, AnimatedBad } from '../components/AnimatedEmojis';
import PrizeRoulette from '../components/PrizeRoulette';
import { Gift, Activity, MousePointerClick, Globe, X, Moon, Sun } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface FollowupOption {
    id: string;
    category: 'Positive' | 'Negative';
    label: string;
}

export default function KioskPage() {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();

    // Core Kiosk States
    const [step, setStep] = useState(1);
    const [rating, setRating] = useState<string | null>(null);
    const [ratingScore, setRatingScore] = useState<number>(0);
    const [ratingCategory, setRatingCategory] = useState<'Positive' | 'Negative'>('Negative');
    const [wonPrize, setWonPrize] = useState<string | null>(null);
    const [gamificationEnabled] = useState(false); // Temporarily disabled by user request (Mocking dashboard premium setting)
    const [commentText, setCommentText] = useState('');

    // Dynamic Data States
    const [followupOptions, setFollowupOptions] = useState<FollowupOption[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Pairing States
    const [companyId] = useState<string | null>(localStorage.getItem('kiosk_company_id'));
    const [locationId] = useState<string | null>(localStorage.getItem('kiosk_location_id'));
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);

    // Enforce Device Pairing
    useEffect(() => {
        let mounted = true;

        const verifyPairing = async () => {
            const storedCompanyId = localStorage.getItem('kiosk_company_id');
            const storedLocationId = localStorage.getItem('kiosk_location_id');

            if (!storedCompanyId || !storedLocationId) {
                navigate('/kiosk/setup');
                return;
            }

            try {
                const { data, error } = await supabase
                    .from('locations')
                    .select('id')
                    .eq('id', storedLocationId)
                    .single();

                if (!mounted) return;

                // Only unpair if the location definitively doesn't exist (not a network error)
                if (error) {
                    // If it's a network/timeout error, allow kiosk to continue (offline resilience)
                    if (error.code === 'PGRST301' || error.message?.includes('timeout') || error.message?.includes('network')) {
                        console.warn('[KioskPage] Network error during pairing check, allowing offline mode');
                        setIsCheckingAuth(false);
                        return;
                    }
                    // Location was deleted - unpair
                    throw new Error("Location not found");
                }

                if (!data) throw new Error("Location not found");

                setIsCheckingAuth(false);
            } catch (err) {
                if (!mounted) return;
                console.warn('[KioskPage] Pairing verification failed:', err);
                localStorage.removeItem('kiosk_company_id');
                localStorage.removeItem('kiosk_location_id');
                navigate('/kiosk/setup');
            }
        };

        verifyPairing();

        return () => { mounted = false; };
    }, [navigate]);

    // Header UI States
    const [showLangMenu, setShowLangMenu] = useState(false);
    const [showAdminExit, setShowAdminExit] = useState(false);
    const [pin, setPin] = useState('');
    const [pinError, setPinError] = useState(false);

    // Dark Mode State
    const [isDarkMode, setIsDarkMode] = useState(false);

    useEffect(() => {
        if (isDarkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [isDarkMode]);

    // Fetch dynamic fallback options on mount
    useEffect(() => {
        const fetchOptions = async () => {
            if (!companyId) return;

            // Fetch DB options specific to the paired company
            const { data, error } = await supabase
                .from('followup_options')
                .select('*')
                .eq('is_active', true)
                .eq('company_id', companyId)
                .order('category')
                .order('label');

            if (data && !error) {
                setFollowupOptions(data);
            }
        };
        fetchOptions();
    }, [companyId]);

    // Auto-reset timer for the "Thank you" screen
    useEffect(() => {
        if (step === 4 || (!gamificationEnabled && step === 3)) {
            const timer = setTimeout(() => {
                setStep(1);
                setRating(null);
                setWonPrize(null);
            }, 6000);
            return () => clearTimeout(timer);
        }
    }, [step, gamificationEnabled]);

    const handleRating = async (selected: string, rawKey: string, score: number) => {
        setRating(selected);
        setRatingScore(score);

        // Determine category for the followup question
        const category = (rawKey === 'excellent' || rawKey === 'good') ? 'Positive' : 'Negative';
        setRatingCategory(category);

        // Check if there are any options configured for this category
        const availableOptions = followupOptions.filter(opt => opt.category === category);

        if (availableOptions.length > 0) {
            setStep(2); // Ask followup
        } else {
            // If no followup options are configured for this emotion, skip to end
            await submitFeedback(selected, score, null, wonPrize);
            setStep(gamificationEnabled ? 3 : 4);
        }
    };

    const handleOptionSelect = async (optionId: string) => {
        if (!gamificationEnabled) {
            await submitFeedback(rating!, ratingScore, optionId, null);
        }
        setStep(gamificationEnabled ? 3 : 4);
    };

    const submitFeedback = async (label: string, score: number, optionId: string | null, prize: string | null, comment?: string) => {
        if (isSubmitting || !locationId) return;
        setIsSubmitting(true);
        try {
            const sanitizedComment = comment ? comment.replace(/[<>]/g, '').trim().slice(0, 500) : null;
            await supabase.from('feedback').insert([{
                location_id: locationId,
                rating_score: score,
                rating_label: label,
                followup_option_id: optionId,
                won_prize: prize,
                ...(sanitizedComment && { comment: sanitizedComment })
            }]);
        } catch (e) {
            console.error("Failed to submit feedback", e);
        } finally {
            setIsSubmitting(false);
        }
    };

    const changeLanguage = (lng: string) => {
        i18n.changeLanguage(lng);
        setShowLangMenu(false);
    };

    const handleAdminExit = () => {
        const correctPin = import.meta.env.VITE_KIOSK_ADMIN_PIN || '1234';
        if (pin === correctPin) {
            navigate('/admin');
        } else {
            setPinError(true);
            setTimeout(() => setPinError(false), 2000);
        }
    };

    if (isCheckingAuth) {
        return <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">Loading configuration...</div>;
    }

    return (
        <div className="min-h-screen bg-white dark:bg-slate-900 flex flex-col font-sans overflow-hidden transition-colors duration-500">
            {/* Header */}
            <header className="flex justify-between items-center px-10 py-8 border-b border-slate-50/0 relative">
                <button
                    onClick={() => setShowAdminExit(true)}
                    className="w-14 h-14 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-600 flex items-center justify-center shadow-sm transition-colors focus:outline-none cursor-pointer"
                >
                    <Activity size={28} strokeWidth={2.5} />
                </button>

                <span className="text-sm font-extrabold tracking-[0.2em] text-slate-900 dark:text-slate-100 uppercase transition-colors">
                    {t('kiosk.header_title')}
                </span>

                <div className="flex items-center gap-4 relative">
                    {/* Dark Mode Toggle */}
                    <button
                        onClick={() => setIsDarkMode(!isDarkMode)}
                        className="p-3 rounded-full transition-colors text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                        {isDarkMode ? <Sun size={24} strokeWidth={2} /> : <Moon size={24} strokeWidth={2} />}
                    </button>

                    {/* Language Dropdown Trigger */}
                    <button
                        onClick={() => setShowLangMenu(!showLangMenu)}
                        className={`p-3 rounded-full transition-colors ${showLangMenu ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                    >
                        <Globe size={28} strokeWidth={1.5} />
                    </button>

                    {/* Language Dropdown */}
                    {showLangMenu && (
                        <div className="absolute right-0 mt-3 w-48 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700 py-2 z-50 animate-in fade-in slide-in-from-top-2">
                            <button
                                onClick={() => changeLanguage('en')}
                                className={`w-full text-left px-5 py-3 text-sm font-bold flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${i18n.language.startsWith('en') ? 'text-blue-600 bg-blue-50/50 dark:bg-blue-900/20 dark:text-blue-400' : 'text-slate-700 dark:text-slate-300'}`}
                            >
                                <span className="text-xl">🇺🇸</span> English
                            </button>
                            <button
                                onClick={() => changeLanguage('es')}
                                className={`w-full text-left px-5 py-3 text-sm font-bold flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${i18n.language.startsWith('es') ? 'text-blue-600 bg-blue-50/50 dark:bg-blue-900/20 dark:text-blue-400' : 'text-slate-700 dark:text-slate-300'}`}
                            >
                                <span className="text-xl">🇪🇸</span> Español
                            </button>
                        </div>
                    )}
                </div>
            </header>

            {/* Admin PIN Modal */}
            {showAdminExit && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center">
                    <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 max-w-sm w-full mx-4 shadow-2xl animate-in zoom-in-95 border border-transparent dark:border-slate-700">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t('kiosk.admin_exit_title')}</h2>
                            <button onClick={() => { setShowAdminExit(false); setPin(''); }} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors">
                                <X size={20} />
                            </button>
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm font-medium">{t('kiosk.admin_exit_subtitle')}</p>
                        <input
                            type="password"
                            className={`w-full px-4 py-3 rounded-xl border ${pinError ? 'border-rose-300 ring-4 ring-rose-500/10' : 'border-slate-200 dark:border-slate-600 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500'} outline-none text-center text-2xl tracking-[0.5em] font-mono mb-4 transition-all bg-transparent text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-600`}
                            placeholder="••••"
                            value={pin}
                            maxLength={4}
                            onChange={(e) => setPin(e.target.value)}
                        />
                        {pinError && <p className="text-rose-500 text-sm font-bold text-center mb-4 animate-in slide-in-from-top-1">{t('kiosk.admin_exit_error')}</p>}
                        <div className="flex gap-3">
                            <button
                                onClick={() => { setShowAdminExit(false); setPin(''); }}
                                className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-bold rounded-xl transition-colors"
                            >
                                {t('kiosk.admin_exit_cancel')}
                            </button>
                            <button
                                onClick={handleAdminExit}
                                className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md transition-all"
                            >
                                {t('kiosk.admin_exit_submit')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content */}
            <main className="flex-1 flex w-full max-w-6xl mx-auto flex-col justify-center items-center px-6 relative z-10" onClick={() => showLangMenu && setShowLangMenu(false)}>

                {step === 1 && (
                    <div className="w-full flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-700">
                        <div className="text-center mb-16">
                            <h1 className="text-5xl md:text-[3.5rem] leading-tight font-extrabold text-slate-900 dark:text-white tracking-tight mb-4 transition-colors">
                                {t('kiosk.question')}
                            </h1>
                            <p className="text-2xl text-slate-500 dark:text-slate-400 font-medium transition-colors">
                                {t('kiosk.subtitle')}
                            </p>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8 w-full max-w-5xl mx-auto auto-rows-fr">
                            <EmojiButton
                                icon={AnimatedExcellent}
                                label={t('kiosk.emoji_excellent')}
                                sublabel={t('kiosk.sub_excellent')}
                                onClick={() => handleRating(t('kiosk.emoji_excellent'), 'excellent', 5)}
                                animationType="bounce"
                                colorClass="text-emerald-500"
                            />
                            <EmojiButton
                                icon={AnimatedGood}
                                label={t('kiosk.emoji_good')}
                                sublabel={t('kiosk.sub_good')}
                                onClick={() => handleRating(t('kiosk.emoji_good'), 'good', 4)}
                                animationType="float"
                                delay={0.2}
                                colorClass="text-blue-500"
                            />
                            <EmojiButton
                                icon={AnimatedAverage}
                                label={t('kiosk.emoji_average')}
                                sublabel={t('kiosk.sub_average')}
                                onClick={() => handleRating(t('kiosk.emoji_average'), 'average', 3)}
                                animationType="wiggle"
                                delay={0.4}
                                colorClass="text-amber-500"
                            />
                            <EmojiButton
                                icon={AnimatedBad}
                                label={t('kiosk.emoji_bad')}
                                sublabel={t('kiosk.sub_bad')}
                                onClick={() => handleRating(t('kiosk.emoji_bad'), 'bad', 1)}
                                animationType="pulse"
                                delay={0.6}
                                colorClass="text-rose-500"
                            />
                        </div>

                        <div className="mt-20 flex items-center justify-center gap-3 text-slate-400">
                            <MousePointerClick size={24} strokeWidth={1.5} />
                            <span className="text-lg font-medium">{t('kiosk.footer_instruction')}</span>
                        </div>
                    </div>
                )}

                {step === 2 && (
                    <div className="w-full flex items-center justify-center animate-in fade-in slide-in-from-bottom-4 duration-700">
                        <div className="max-w-2xl text-center">
                            <h1 className="text-4xl md:text-[3.5rem] leading-tight font-extrabold text-slate-900 tracking-tight mb-4">
                                {t('kiosk.followup_question')}
                            </h1>
                            <p className="text-2xl text-slate-500 mb-16 font-medium">
                                {t('kiosk.followup_subtitle', { rating: rating?.toLowerCase() })}
                            </p>
                            <div className="grid grid-cols-2 gap-6 w-full max-w-xl mx-auto">
                                {followupOptions.filter(opt => opt.category === ratingCategory).map((option) => (
                                    <button
                                        key={option.id}
                                        disabled={isSubmitting}
                                        onClick={() => handleOptionSelect(option.id)}
                                        className="bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold py-6 px-4 md:px-6 text-lg md:text-xl rounded-3xl transition-all duration-300 transform hover:-translate-y-1 hover:shadow-md border border-slate-100/50 dark:border-slate-700 disabled:opacity-50"
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {step === 3 && gamificationEnabled && (
                    <div className="w-full flex justify-center items-center">
                        <PrizeRoulette
                            onComplete={(prize) => {
                                setWonPrize(prize);
                                setStep(4);
                            }}
                        />
                    </div>
                )}

                {(step === 4 || (!gamificationEnabled && step === 3)) && (
                    <div className="animate-in zoom-in-95 duration-500 flex flex-col items-center bg-slate-50 dark:bg-slate-800 p-16 rounded-[3rem] text-center max-w-2xl mx-auto w-full border border-slate-100/50 dark:border-slate-700">
                        <div className="w-24 h-24 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-8 text-blue-600 dark:text-blue-400">
                            <Gift size={48} />
                        </div>
                        <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
                            {t('kiosk.thank_you_title')}
                        </h1>
                        <p className="text-slate-500 text-xl font-medium leading-relaxed mb-6 max-w-lg" dangerouslySetInnerHTML={{ __html: t('kiosk.thank_you_subtitle').replace('<1>', '<span class="text-blue-600 font-extrabold">').replace('</1>', '</span>') }} />

                        {wonPrize && wonPrize !== 'No Prize' && (
                            <div className="mb-10 px-6 py-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-2xl animate-in zoom-in">
                                <p className="text-green-800 dark:text-green-300 font-bold text-xl mb-1">
                                    You won: {wonPrize}! 🎉
                                </p>
                                <p className="text-green-600 dark:text-green-400 font-medium">Please screenshot or show this to your cashier to claim.</p>
                            </div>
                        )}

                        <div className="w-full relative max-w-lg">
                            <input
                                type="text"
                                placeholder={t('kiosk.input_placeholder')}
                                value={commentText}
                                onChange={(e) => setCommentText(e.target.value.slice(0, 500))}
                                maxLength={500}
                                className="w-full py-5 px-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/10 font-medium text-slate-800 dark:text-slate-100 text-lg mb-6 shadow-sm placeholder:text-slate-400 dark:placeholder:text-slate-500"
                            />
                            <button
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xl py-5 rounded-2xl shadow-md shadow-blue-600/20 transition-all hover:shadow-lg hover:shadow-blue-600/30 active:scale-95"
                                onClick={async () => {
                                    if (rating && ratingScore) {
                                        await submitFeedback(rating, ratingScore, null, wonPrize, commentText);
                                    }
                                    setCommentText('');
                                    setStep(1);
                                    setRating(null);
                                    setWonPrize(null);
                                }}
                            >
                                {t('kiosk.submit_button')}
                            </button>
                            <button
                                className="text-slate-400 text-base mt-8 font-bold cursor-pointer hover:text-slate-600 transition-colors bg-transparent border-none w-full"
                                onClick={() => {
                                    setCommentText('');
                                    setStep(1);
                                    setRating(null);
                                    setWonPrize(null);
                                }}
                            >
                                {t('kiosk.cancel_button')}
                            </button>
                        </div>
                    </div>
                )}
            </main>

            {/* Footer */}
            <footer className="w-full px-10 pb-8 pt-6 relative z-0">
                <div className="w-full flex flex-col justify-end">
                    <div className="flex justify-between items-center text-[11px] font-extrabold tracking-widest text-slate-400 dark:text-slate-500 mb-4 uppercase">
                        <div className="flex items-center gap-2.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
                            {t('kiosk.kiosk_active')}
                        </div>
                        <div className="text-slate-400/80 dark:text-slate-500/80">ID: STATION-{locationId ? locationId.substring(0, 8).toUpperCase() : 'UNLINKED'}</div>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-600 rounded-full w-full"></div>
                    </div>
                    {/* iOS home indicator */}
                    <div className="w-36 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mt-6"></div>
                </div>
            </footer>
        </div>
    );
}

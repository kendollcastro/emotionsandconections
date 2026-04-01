import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { Shield, Smartphone, ArrowRight, Loader2, CheckCircle2, ShieldAlert } from 'lucide-react';

export default function KioskSetupPage() {
    const navigate = useNavigate();

    const [pin, setPin] = useState(['', '', '', '', '', '']);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    // If already paired, redirect immediately
    useEffect(() => {
        const companyId = localStorage.getItem('kiosk_company_id');
        const locationId = localStorage.getItem('kiosk_location_id');
        if (companyId && locationId) {
            navigate('/kiosk');
        }
    }, [navigate]);

    const handlePinChange = (index: number, value: string) => {
        if (!/^[a-zA-Z0-9]*$/.test(value)) return; // Only allow alphanumeric

        const newPin = [...pin];
        newPin[index] = value.toUpperCase();
        setPin(newPin);
        setError(null); // Clear any previous error

        // Auto focus next input
        if (value && index < 5) {
            const nextInput = document.getElementById(`pin-${index + 1}`);
            if (nextInput) {
                nextInput.focus();
            }
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        // Handle backspace to move to previous input
        if (e.key === 'Backspace' && !pin[index] && index > 0) {
            const prevInput = document.getElementById(`pin-${index - 1}`);
            if (prevInput) {
                prevInput.focus();
            }
        }
    };

    const verifyPairingCode = async () => {
        const fullPin = pin.join('');
        if (fullPin.length !== 6) {
            setError('Please enter the full 6-character pairing code.');
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            // 1. Query the code
            const { data, error: selectError } = await supabase
                .from('device_pairings')
                .select('*')
                .eq('pairing_code', fullPin)
                .is('is_used', false)
                .gte('expires_at', new Date().toISOString())
                .single();

            if (selectError || !data) {
                throw new Error('Invalid or expired pairing code.');
            }

            // 2. Mark code as used
            const { error: updateError } = await supabase
                .from('device_pairings')
                .update({ is_used: true })
                .eq('id', data.id);

            if (updateError) {
                throw new Error('Failed to claim pairing code.');
            }

            // 3. Save to Local Storage
            localStorage.setItem('kiosk_company_id', data.company_id);
            localStorage.setItem('kiosk_location_id', data.location_id);

            setSuccess(true);

            // Redirect after brief delay to show success state
            setTimeout(() => {
                navigate('/kiosk');
            }, 1500);

        } catch (err: any) {
            console.error('Pairing Error:', err);
            setError(err.message || 'Failed to verify pairing code.');
            // Clear PIN on error
            setPin(['', '', '', '', '', '']);
            document.getElementById('pin-0')?.focus();
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 relative overflow-hidden font-sans">
            {/* Ambient Background Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-500/10 blur-[120px] rounded-full pointer-events-none"></div>

            <div className="w-full max-w-md bg-slate-900 border border-slate-800 p-10 rounded-3xl shadow-2xl relative z-10 animate-in fade-in slide-in-from-bottom-8 duration-500">
                {/* Header Icon */}
                <div className="w-16 h-16 bg-blue-500/10 border border-blue-500/20 rounded-2xl flex items-center justify-center mb-8 mx-auto shadow-inner">
                    <Smartphone className="text-blue-400" size={32} />
                </div>

                <div className="text-center mb-10">
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-3">
                        Terminal Setup
                    </h1>
                    <p className="text-slate-400 text-sm max-w-[280px] mx-auto leading-relaxed">
                        Enter the 6-digit pairing code generated from your Pulse BI dashboard to link this device.
                    </p>
                </div>

                {success ? (
                    <div className="flex flex-col items-center justify-center py-8 animate-in zoom-in-50 duration-300">
                        <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mb-4">
                            <CheckCircle2 className="text-emerald-500" size={40} />
                        </div>
                        <h2 className="text-xl font-bold text-white">Device Paired Successfully</h2>
                        <p className="text-sm text-emerald-400 mt-2">Initializing kiosk environment...</p>
                    </div>
                ) : (
                    <div className="space-y-8">
                        {/* PIN Inputs */}
                        <div className="flex justify-center gap-3">
                            {pin.map((digit, index) => (
                                <input
                                    key={index}
                                    id={`pin-${index}`}
                                    type="text"
                                    maxLength={1}
                                    value={digit}
                                    onChange={(e) => handlePinChange(index, e.target.value)}
                                    onKeyDown={(e) => handleKeyDown(index, e)}
                                    disabled={isLoading}
                                    className="w-12 h-16 bg-slate-950 border-2 border-slate-700/50 rounded-xl text-center text-2xl font-bold text-white uppercase focus:outline-none focus:border-blue-500 focus:bg-slate-900 transition-all shadow-inner disabled:opacity-50"
                                    autoComplete="off"
                                />
                            ))}
                        </div>

                        {error && (
                            <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
                                <ShieldAlert size={18} className="text-rose-500 shrink-0 mt-0.5" />
                                <p className="text-sm text-rose-400 leading-tight">{error}</p>
                            </div>
                        )}

                        <button
                            onClick={verifyPairingCode}
                            disabled={isLoading || pin.join('').length < 6}
                            className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold rounded-xl transition-all shadow-[0_0_40px_-10px_rgba(37,99,235,0.4)] disabled:shadow-none"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="animate-spin" size={20} />
                                    Verifying Connection...
                                </>
                            ) : (
                                <>
                                    Establish Terminal Link
                                    <ArrowRight size={20} />
                                </>
                            )}
                        </button>
                    </div>
                )}
            </div>

            {/* Security Badge */}
            <div className="mt-12 flex items-center gap-2 text-slate-500 text-xs font-medium bg-slate-900/50 px-4 py-2 rounded-full border border-slate-800/50">
                <Shield size={14} />
                End-to-End Encrypted Handshake
            </div>
        </div>
    );
}

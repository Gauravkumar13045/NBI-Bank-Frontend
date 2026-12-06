import React, { useEffect, useMemo, useState } from "react";
import { apiUrl } from "../config/api.js";

const formatCurrency = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

export default function TransferMoney({ onTransferSuccess }) {
    const [accounts, setAccounts] = useState([]);
    const [loadingAccounts, setLoadingAccounts] = useState(true);



    const [senderId, setSenderId] = useState("");

    const [receiverAccountNumber, setReceiverAccountNumber] = useState("");
    const [receiverIfsc, setReceiverIfsc] = useState("");

    const [verifiedReceiver, setVerifiedReceiver] = useState(null);

    const [transactionPin, setTransactionPin] = useState("");

    const [hasTransactionPin, setHasTransactionPin] = useState(false);
    const [pinLoading, setPinLoading] = useState(true);

    const [newPin, setNewPin] = useState("");
    const [confirmPin, setConfirmPin] = useState("");
    const [creatingPin, setCreatingPin] = useState(false);


    const [amount, setAmount] = useState("");
    const [description, setDescription] = useState("Personal Transfer");

    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [successData, setSuccessData] = useState(null);
    const [verifyingReceiver, setVerifyingReceiver] = useState(false);

    const selectedAccount = useMemo(
        () => accounts.find((account) => String(account.id) === String(senderId)),
        [accounts, senderId]
    );

    const balance = Number(selectedAccount?.balance || 0);
    const numericAmount = Number(amount);

    const presets = [500, 1000, 2000, 5000];

    // Fetch logged-in user's accounts
    const fetchAccounts = async () => {
        try {
            const response = await fetch(apiUrl("/api/accounts"), {
                method: "GET",
                credentials: "include",
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to load accounts.");
            }

            const userAccounts = data.accounts || [];
            setAccounts(userAccounts);

            if (userAccounts.length > 0 && !senderId) {
                setSenderId(String(userAccounts[0].id));
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoadingAccounts(false);
        }
    };

    const fetchPinStatus = async () => {
        try {
            const response = await fetch(
                apiUrl("/api/transaction-pin/status"),
                {
                    method: "GET",
                    credentials: "include",
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to check PIN status.");
            }

            setHasTransactionPin(data.has_pin);

        } catch (error) {
            setError(error.message);
        } finally {
            setPinLoading(false);
        }
    };



    const handleCreatePin = async (event) => {
        event.preventDefault();

        setError("");

        if (!/^\d{6}$/.test(newPin)) {
            setError("PIN must contain exactly 6 digits.");
            return;
        }

        if (newPin !== confirmPin) {
            setError("PINs do not match.");
            return;
        }

        setCreatingPin(true);

        try {
            const response = await fetch(
                apiUrl("/api/transaction-pin"),
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        pin: newPin,
                        confirm_pin: confirmPin,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to create PIN.");
            }

            setHasTransactionPin(true);
            setNewPin("");
            setConfirmPin("");
            setError("");

        } catch (error) {
            setError(error.message);
        } finally {
            setCreatingPin(false);
        }
    };


    const handleVerifyReceiver = async () => {
        setError("");
        setVerifiedReceiver(null);

        const accountNumber = receiverAccountNumber.trim();
        const ifsc = receiverIfsc.trim().toUpperCase();

        if (!/^\d{6,20}$/.test(accountNumber)) {
            setError("Please enter a valid account number.");
            return;
        }

        if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
            setError("Please enter a valid IFSC code.");
            return;
        }

        try {
            const response = await fetch(
                apiUrl("/api/transactions/verify-beneficiary"),
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        account_number: accountNumber,
                        ifsc_code: ifsc,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Receiver verification failed.");
            }

            setVerifiedReceiver({
                ...data.beneficiary,
                account_number: accountNumber,
                ifsc_code: ifsc,
            });

        } catch (error) {
            setError(error.message);
        }
    };



    const validateTransfer = () => {
        if (!senderId) return "Please select a sender account.";

        if (!receiverAccountNumber.trim()) {
            return "Please enter receiver account number.";
        }

        if (!receiverIfsc.trim()) {
            return "Please enter receiver IFSC code.";
        }

        if (!verifiedReceiver) {
            return "Please verify the receiver account first.";
        }

        if (
            verifiedReceiver.account_number !== receiverAccountNumber.trim() ||
            verifiedReceiver.ifsc_code !== receiverIfsc.trim().toUpperCase()
        ) {
            return "Receiver details changed. Please verify again.";
        }

        if (!amount || !Number.isFinite(numericAmount) || numericAmount <= 0) {
            return "Please enter a valid transfer amount.";
        }

        if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
            return "Amount can have a maximum of 2 decimal places.";
        }

        if (numericAmount > balance) {
            return "Insufficient account balance.";
        }

        if (numericAmount > 9999999999999.99) {
            return "Transfer amount exceeds the allowed limit.";
        }

        return "";
    };

    const handleContinue = (event) => {
        event.preventDefault();
        setError("");

        const validationError = validateTransfer();

        if (validationError) {
            setError(validationError);
            return;
        }

        setStep(2);
    };

    const handleTransfer = async () => {
        setError("");
        if (!/^\d{6}$/.test(transactionPin)) {
            setError("Please enter your 6-digit transaction PIN.");
            return;
        }
        setLoading(true);

        try {
            const response = await fetch(apiUrl("/api/transactions/transfer"), {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    sender_account_id: Number(senderId),

                    receiver_account_number: receiverAccountNumber.trim(),

                    receiver_ifsc: receiverIfsc.trim().toUpperCase(),

                    amount: Number(amount).toFixed(2),

                    description: description.trim() || "Personal Transfer",

                    transaction_pin: transactionPin,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || data.message || "Transfer could not be completed."
                );
            }

            setSuccessData(data);
            setTransactionPin("");
            setStep(3);

            await fetchAccounts();

            if (onTransferSuccess) {
                onTransferSuccess(data);
            }
        } catch (err) {
            setError(err.message);
            setTransactionPin("");

        } finally {
            setLoading(false);
        }
    };

    const resetTransfer = () => {
        setReceiverAccountNumber("");
        setReceiverIfsc("");
        setVerifiedReceiver(null);
        setTransactionPin("");
        setAmount("");
        setDescription("Personal Transfer");
        setError("");
        setSuccessData(null);
        setStep(1);
        fetchAccounts();
    };

    useEffect(() => {
        fetchAccounts();
        fetchPinStatus();
    }, []);


    {/* CHECK PIN STATUS */ }

    if (pinLoading) {
        return (
            <div className="min-h-[65vh] w-full flex items-center justify-center bg-[#11110f] p-4 sm:p-6 rounded-2xl">
                <div className="w-full max-w-md">

                    {/* Loader Card */}
                    <div className="relative overflow-hidden rounded-3xl border border-[#d8b45c]/20 bg-linear-to-br from-[#211e17] via-[#191815] to-[#11110f] p-8 sm:p-10 text-center shadow-[0_20px_70px_rgba(0,0,0,0.4)]">

                        {/* Ambient Glow */}
                        <div className="absolute -top-20 left-1/2 -translate-x-1/2 h-48 w-48 rounded-full bg-[#d8b45c]/10 blur-3xl" />

                        {/* Animated Loader */}
                        <div className="relative mx-auto mb-8 flex h-24 w-24 items-center justify-center">

                            <div className="absolute inset-0 rounded-full border-[3px] border-[#d8b45c]/10" />

                            <div className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-[#d8b45c] border-r-[#d8b45c]/40 animate-spin" />

                            <div className="absolute inset-3 rounded-full border border-[#d8b45c]/20" />

                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#d8b45c]/10 text-[#e6c77c] shadow-[0_0_25px_rgba(216,180,92,0.12)]">
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    className="h-7 w-7"
                                >
                                    <path d="M3 10h18M5 10V20M9 10V20M15 10V20M19 10V20M2 20h20M12 3 2 8h20L12 3Z" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </div>
                        </div>

                        {/* Text */}
                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.35em] text-[#d8b45c]/70">
                            NBI Digital Banking
                        </p>

                        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                            Preparing Your Accounts
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-gray-400">
                            Securely retrieving your account information.
                            Please wait a moment.
                        </p>

                        {/* Animated Progress Bar */}
                        <div className="mt-8 h-0.75 w-full overflow-hidden rounded-full bg-white/5">
                            <div className="h-full w-1/3 rounded-full bg-linear-to-r from-transparent via-[#d8b45c] to-transparent animate-[loading_1.5s_ease-in-out_infinite]" />
                        </div>

                        <p className="mt-5 text-[10px] uppercase tracking-[0.2em] text-gray-500">
                            <span className="mr-2 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#d8b45c]" />
                            Establishing secure connection
                        </p>
                    </div>

                    <p className="mt-5 text-center text-[10px] tracking-wider text-gray-600">
                        YOUR SECURITY IS OUR PRIORITY
                    </p>
                </div>
            </div>
        );
    }


    /* FIRST TIME PIN SETUP */

    if (!hasTransactionPin) {
        return (
            <div className="min-h-screen bg-[#11110f] text-white p-4 flex items-center justify-center">

                <div className="w-full max-w-md bg-[#191815] border border-[#393329] rounded-2xl p-7 shadow-xl">

                    <div className="w-16 h-16 rounded-2xl bg-[#d8b45c]/10 border border-[#d8b45c]/30 flex items-center justify-center mx-auto">

                        <svg
                            className="w-8 h-8 text-[#d8b45c]"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            viewBox="0 0 24 24"
                        >
                            <rect x="3" y="11" width="18" height="11" rx="2" />
                            <path d="M7 11V7a5 5 0 0110 0v4" />
                        </svg>

                    </div>

                    <h2 className="text-2xl text-center font-semibold mt-6">
                        Create Transaction PIN
                    </h2>

                    <p className="text-gray-400 text-sm text-center mt-2 mb-7">
                        Set a 6-digit PIN to authorize your payments.
                    </p>

                    <form onSubmit={handleCreatePin} className="space-y-5">

                        <div>
                            <label className="block text-sm text-gray-300 mb-2">
                                Enter New PIN
                            </label>

                            <input
                                type="password"
                                inputMode="numeric"
                                maxLength={6}
                                value={newPin}
                                onChange={(e) => {
                                    setNewPin(
                                        e.target.value.replace(/\D/g, "")
                                    );
                                }}
                                placeholder="Enter 6-digit PIN"
                                className="w-full bg-[#11110f] border border-[#494133] rounded-xl p-4 text-white tracking-widest outline-none focus:border-[#d8b45c]"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm text-gray-300 mb-2">
                                Confirm New PIN
                            </label>

                            <input
                                type="password"
                                inputMode="numeric"
                                maxLength={6}
                                value={confirmPin}
                                onChange={(e) => {
                                    setConfirmPin(
                                        e.target.value.replace(/\D/g, "")
                                    );
                                }}
                                placeholder="Confirm 6-digit PIN"
                                className="w-full bg-[#11110f] border border-[#494133] rounded-xl p-4 text-white tracking-widest outline-none focus:border-[#d8b45c]"
                                required
                            />
                        </div>

                        {error && (
                            <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-3 text-sm">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={creatingPin}
                            className="w-full bg-[#d8b45c] hover:bg-[#ebca7b] text-black font-semibold rounded-xl py-4 disabled:opacity-50 transition"
                        >
                            {creatingPin ? "Creating PIN..." : "Create Secure PIN"}
                        </button>

                    </form>

                    <p className="text-gray-500 text-xs text-center mt-5">
                        Your PIN is stored securely as a hash.
                    </p>

                </div>
            </div>
        );
    }



    if (loadingAccounts) {
        return (
            <div className="min-h-[65vh] w-full flex items-center justify-center bg-[#11110f] p-4 sm:p-6 rounded-2xl">
                <div className="w-full max-w-md">

                    {/* Loader Card */}
                    <div className="relative overflow-hidden rounded-3xl border border-[#d8b45c]/20 bg-linear-to-br from-[#211e17] via-[#191815] to-[#11110f] p-8 sm:p-10 text-center shadow-[0_20px_70px_rgba(0,0,0,0.4)]">

                        {/* Ambient Glow */}
                        <div className="absolute -top-20 left-1/2 -translate-x-1/2 h-48 w-48 rounded-full bg-[#d8b45c]/10 blur-3xl" />

                        {/* Animated Loader */}
                        <div className="relative mx-auto mb-8 flex h-24 w-24 items-center justify-center">

                            <div className="absolute inset-0 rounded-full border-[3px] border-[#d8b45c]/10" />

                            <div className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-[#d8b45c] border-r-[#d8b45c]/40 animate-spin" />

                            <div className="absolute inset-3 rounded-full border border-[#d8b45c]/20" />

                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#d8b45c]/10 text-[#e6c77c] shadow-[0_0_25px_rgba(216,180,92,0.12)]">
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    className="h-7 w-7"
                                >
                                    <path d="M3 10h18M5 10V20M9 10V20M15 10V20M19 10V20M2 20h20M12 3 2 8h20L12 3Z" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </div>
                        </div>

                        {/* Text */}
                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.35em] text-[#d8b45c]/70">
                            NBI Digital Banking
                        </p>

                        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                            Preparing Your Accounts
                        </h2>

                        <p className="mt-3 text-sm leading-6 text-gray-400">
                            Securely retrieving your account information.
                            Please wait a moment.
                        </p>

                        {/* Animated Progress Bar */}
                        <div className="mt-8 h-0.75 w-full overflow-hidden rounded-full bg-white/5">
                            <div className="h-full w-1/3 rounded-full bg-linear-to-r from-transparent via-[#d8b45c] to-transparent animate-[loading_1.5s_ease-in-out_infinite]" />
                        </div>

                        <p className="mt-5 text-[10px] uppercase tracking-[0.2em] text-gray-500">
                            <span className="mr-2 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#d8b45c]" />
                            Establishing secure connection
                        </p>
                    </div>

                    <p className="mt-5 text-center text-[10px] tracking-wider text-gray-600">
                        YOUR SECURITY IS OUR PRIORITY
                    </p>
                </div>
            </div>
        );
    }





    return (
        <div className="min-h-screen bg-[#11110f] text-white p-4 sm:p-6 lg:p-8">
            <div className="max-w-6xl mx-auto">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                    <div>
                        <p className="text-[#c4a45c] text-xs tracking-[0.25em] uppercase mb-2">
                            NBI Digital Banking
                        </p>

                        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
                            Money <span className="text-[#d8b45c]">Transfer</span>
                        </h1>

                        <p className="text-gray-400 mt-2 text-sm">
                            Transfer money securely and instantly.
                        </p>
                    </div>

                    <div className="border border-[#4a402b] bg-[#1b1914] rounded-xl px-4 py-3">
                        <p className="text-xs text-gray-400">Transfer Service</p>
                        <p className="text-[#d8b45c] text-sm font-medium mt-1">
                            ● Secure Banking
                        </p>
                    </div>
                </div>


                {/* Dynamic Stepper */}
                <div className="w-full max-w-2xl mx-auto mb-10 px-2 sm:px-5">

                    <div className="relative grid grid-cols-3">

                        {/* Connecting Line Background */}
                        <div className="absolute left-[20%] right-[20%] top-5 h-0.75 -translate-y-1/2 rounded-full bg-[#393329]" />

                        {/* First Connecting Line: Details → Review */}
                        <div
                            className={`absolute left-[16.666%] top-5 h-0.75 -translate-y-1/2 rounded-full transition-all duration-700 ease-in-out ${step >= 2
                                ? "w-[30%] bg-linear-to-r from-[#d8b45c] to-[#e8ca7c] shadow-[0_0_10px_rgba(216,180,92,0.35)]"
                                : "w-0 bg-[#d8b45c]"
                                }`}
                        />

                        {/* Second Connecting Line: Review → Success */}
                        <div
                            className={`absolute left-1/2 top-5 h-0.75 -translate-y-1/2 rounded-full transition-all duration-700 ease-in-out ${step >= 3
                                ? "w-[30%] bg-linear-to-r from-[#d8b45c] to-[#e8ca7c] shadow-[0_0_10px_rgba(216,180,92,0.35)]"
                                : "w-0 bg-[#d8b45c]"
                                }`}
                        />

                        {[
                            { number: 1, title: "Details", subtitle: "Enter information" },
                            { number: 2, title: "Review", subtitle: "Verify transfer" },
                            { number: 3, title: "Success", subtitle: "Transfer complete" },
                        ].map((item) => {

                            const isCompleted = step > item.number;
                            const isActive = step === item.number;
                            const isReached = step >= item.number;

                            return (
                                <div
                                    key={item.number}
                                    className="relative z-10 flex flex-col items-center min-w-0"
                                >
                                    {/* Step Circle */}
                                    <div
                                        className={`
                            relative flex h-10 w-10 sm:h-11 sm:w-11
                            items-center justify-center rounded-full
                            border-2 text-sm font-bold
                            transition-all duration-500
                            ${isCompleted
                                                ? "border-[#d8b45c] bg-[#d8b45c] text-[#11110f] shadow-[0_0_18px_rgba(216,180,92,0.35)]"
                                                : isActive
                                                    ? "border-[#d8b45c] bg-[#d8b45c]/15 text-[#e8ca7c] shadow-[0_0_20px_rgba(216,180,92,0.25)] scale-110"
                                                    : "border-[#494133] bg-[#191815] text-gray-500"
                                            }
                        `}
                                    >
                                        {isCompleted ? (
                                            <svg
                                                className="h-5 w-5"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="3"
                                            >
                                                <path
                                                    d="m5 12 4 4L19 6"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                />
                                            </svg>
                                        ) : (
                                            item.number
                                        )}

                                        {/* Active Circle Glow */}
                                        {isActive && (
                                            <span className="absolute -inset-1.25 rounded-full border border-[#d8b45c]/30 animate-pulse" />
                                        )}
                                    </div>

                                    {/* Step Information */}
                                    <div className="mt-3 text-center">
                                        <p
                                            className={`text-xs sm:text-sm font-semibold transition-colors duration-500 ${isReached
                                                ? "text-[#e8ca7c]"
                                                : "text-gray-500"
                                                }`}
                                        >
                                            {item.title}
                                        </p>

                                        <p className="hidden sm:block mt-1 text-[10px] text-gray-500">
                                            {item.subtitle}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>


                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* Main transfer panel */}
                    <div className="lg:col-span-2">
                        <div className="bg-[#191815] border border-[#393329] rounded-2xl p-5 sm:p-7 shadow-xl">

                            {step === 1 && (
                                <>
                                    <div className="mb-7">
                                        <h2 className="text-xl font-semibold">
                                            Transfer Details
                                        </h2>
                                        <p className="text-sm text-gray-400 mt-1">
                                            Enter the receiver details and amount.
                                        </p>
                                    </div>

                                    <form onSubmit={handleContinue} className="space-y-6">

                                        {/* Sender */}
                                        <div>
                                            <label className="block text-sm text-gray-300 mb-2">
                                                From Account
                                            </label>

                                            <select
                                                value={senderId}
                                                onChange={(e) => setSenderId(e.target.value)}
                                                className="w-full cursor-pointer bg-[#11110f] border border-[#494133] rounded-xl p-4 text-white outline-none focus:border-[#d8b45c]"
                                                required
                                            >
                                                {accounts.map((account) => (
                                                    <option key={account.id} value={account.id}>
                                                        {account.account_type} ••••{" "}
                                                        {String(account.account_number || account.id).slice(-4)}
                                                        {" — ₹"}
                                                        {formatCurrency(account.balance)}
                                                    </option>
                                                ))}
                                            </select>

                                            {selectedAccount && (
                                                <div className="flex justify-between mt-3 text-xs">
                                                    <span className="text-gray-500">
                                                        Available Balance
                                                    </span>
                                                    <span className="text-[#d8b45c] font-medium">
                                                        ₹{formatCurrency(balance)}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Receiver */}

                                        {/* RECEIVER ACCOUNT DETAILS */}

                                        <div className="space-y-4">

                                            <div>
                                                <label className="block text-sm text-gray-300 mb-2">
                                                    Receiver Account Number
                                                </label>

                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    value={receiverAccountNumber}
                                                    maxLength={20}
                                                    onChange={(e) => {
                                                        setReceiverAccountNumber(
                                                            e.target.value.replace(/\D/g, "")
                                                        );
                                                        setVerifiedReceiver(null);
                                                    }}
                                                    placeholder="Enter account number"
                                                    className="w-full bg-[#11110f] border border-[#494133] rounded-xl p-4 text-white outline-none focus:border-[#d8b45c]"
                                                    required
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm text-gray-300 mb-2">
                                                    Receiver IFSC Code
                                                </label>

                                                <input
                                                    type="text"
                                                    value={receiverIfsc}
                                                    maxLength={11}
                                                    onChange={(e) => {
                                                        setReceiverIfsc(
                                                            e.target.value.toUpperCase()
                                                        );
                                                        setVerifiedReceiver(null);
                                                    }}
                                                    placeholder="Example: NBIN0000001"
                                                    className="w-full bg-[#11110f] border border-[#494133] rounded-xl p-4 text-white uppercase outline-none focus:border-[#d8b45c]"
                                                    required
                                                />
                                            </div>


                                            <button
                                                type="button"
                                                onClick={handleVerifyReceiver}
                                                disabled={verifyingReceiver}
                                                className="
        group relative inline-flex items-center justify-center gap-2.5
        w-full
        cursor-pointer
        px-5 py-3.5
        rounded-xl
        border border-[#d8b45c]/50
        bg-linear-to-r from-[#211e17] via-[#292319] to-[#211e17]
        text-[#e8ca7c]
        text-sm font-semibold tracking-wide
        shadow-[0_4px_20px_rgba(216,180,92,0.08)]
        transition-all duration-300 ease-out
        hover:border-[#e8ca7c]
        hover:bg-[#d8b45c]
        hover:text-[#11110f]
        hover:shadow-[0_0_22px_rgba(216,180,92,0.18)]
        hover:-translate-y-0.5
        active:translate-y-0 active:scale-[0.99]
        disabled:opacity-50
        disabled:cursor-not-allowed
        disabled:hover:translate-y-0
    "
                                            >
                                                {verifyingReceiver ? (
                                                    <>
                                                        <svg
                                                            className="w-4 h-4 animate-spin"
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                        >
                                                            <circle
                                                                cx="12"
                                                                cy="12"
                                                                r="10"
                                                                stroke="currentColor"
                                                                strokeWidth="3"
                                                                className="opacity-25"
                                                            />
                                                            <path
                                                                d="M22 12a10 10 0 0 0-10-10"
                                                                stroke="currentColor"
                                                                strokeWidth="3"
                                                                strokeLinecap="round"
                                                            />
                                                        </svg>
                                                        Verifying Receiver...
                                                    </>
                                                ) : (
                                                    <>
                                                        <svg
                                                            className="w-4 h-4 transition-transform duration-300 group-hover:scale-110"
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="1.8"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                        >
                                                            <circle cx="12" cy="12" r="10" />
                                                            <path d="m9 12 2 2 4-4" />
                                                        </svg>

                                                        <span>Verify Receiver</span>

                                                        <svg
                                                            className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="1.8"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                        >
                                                            <path d="M5 12h14" />
                                                            <path d="m12 5 7 7-7 7" />
                                                        </svg>
                                                    </>
                                                )}
                                            </button>



                                            {verifiedReceiver && (
                                                <div className="
        relative overflow-hidden
        rounded-xl
        border border-[#b99a4b]/40
        bg-linear-to-br from-[#17150f] via-[#100f0c] to-[#0b0b0b]
        p-5
        shadow-[0_4px_24px_rgba(0,0,0,0.25)]
        animate-in fade-in slide-in-from-bottom-2 duration-300
    ">

                                                    {/* Subtle Gold Background Effect */}
                                                    <div className="
            absolute -top-16 -right-16
            w-40 h-40
            rounded-full
            bg-[#c9a646]/[0.07]
            blur-3xl
            pointer-events-none
        " />

                                                    {/* Header */}
                                                    <div className="relative flex items-center justify-between gap-3 mb-5">

                                                        <div className="flex items-center gap-3">

                                                            <div className="
                                                            flex items-center justify-center
                                                            w-10 h-10
                                                            rounded-xl
                                                            border border-[#c9a646]/30
                                                            bg-[#c9a646]/10
                                                            text-green-400
                                                              ">
                                                                <svg
                                                                    className="w-5 h-5"
                                                                    viewBox="0 0 24 24"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    strokeWidth="1.8"
                                                                    strokeLinecap="round"
                                                                    strokeLinejoin="round"
                                                                >
                                                                    <circle cx="12" cy="12" r="10" />
                                                                    <path d="m8 12 2.5 2.5L16 9" />
                                                                </svg>
                                                            </div>

                                                            <div>
                                                                <p className="text-green-400 text-sm font-semibold">
                                                                    Receiver Verified
                                                                </p>
                                                                <p className="text-[#88847a] text-xs mt-1">
                                                                    Beneficiary details confirmed
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <span className="
                                                          inline-flex items-center gap-1.5
                                                          rounded-full
                                                          border border-[#c9a646]/30
                                                          bg-[#c9a646]/10
                                                          px-3 py-1.5
                                                          text-green-400
                                                          text-xs font-semibold
                                                         ">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
                                                            Verified
                                                        </span>
                                                    </div>

                                                    {/* Divider */}
                                                    <div className="h-px bg-linear-to-r from-transparent via-[#a78b43]/40 to-transparent mb-4" />

                                                    {/* Account Holder */}
                                                    <div className="relative mb-4">
                                                        <p className="text-[#8f8a7e] text-xs font-medium uppercase tracking-wider mb-1.5">
                                                            Account Holder Name
                                                        </p>

                                                        <p className="text-green-400 text-base font-semibold tracking-wide">
                                                            {verifiedReceiver.account_holder_name}
                                                        </p>
                                                    </div>

                                                    {/* Account Details */}
                                                    <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-3">

                                                        <div className="
                                                          rounded-lg
                                                          border border-[#393226]
                                                        bg-[#191711]/80
                                                          p-3
                                                        ">
                                                            <p className="text-[#8f8a7e] text-xs mb-2">
                                                                Account Number
                                                            </p>

                                                            <div className="flex items-center gap-2">
                                                                <svg
                                                                    className="w-4 h-4 text-[#c9a646] shrink-0"
                                                                    viewBox="0 0 24 24"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    strokeWidth="1.8"
                                                                >
                                                                    <rect x="3" y="5" width="18" height="14" rx="2" />
                                                                    <path d="M3 10h18" />
                                                                </svg>

                                                                <p className="text-[#e7dfcd] text-sm font-medium tracking-wide">
                                                                    {verifiedReceiver.masked_account_number}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="
                                                                  rounded-lg
                                                                  border border-[#393226]
                                                                  bg-[#191711]/80
                                                                  p-3
                                                                 ">
                                                            <p className="text-[#8f8a7e] text-xs mb-2">
                                                                IFSC Code
                                                            </p>

                                                            <div className="flex items-center gap-2">
                                                                <svg
                                                                    className="w-4 h-4 text-[#c9a646] shrink-0"
                                                                    viewBox="0 0 24 24"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    strokeWidth="1.8"
                                                                >
                                                                    <path d="M3 10h18" />
                                                                    <path d="M5 10v9m4-9v9m6-9v9m4-9v9M3 21h18M12 3 3 8h18l-9-5Z" />
                                                                </svg>

                                                                <p className="text-[#e7dfcd] text-sm font-semibold tracking-wider">
                                                                    {verifiedReceiver.ifsc_code}
                                                                </p>
                                                            </div>
                                                        </div>

                                                    </div>

                                                    {/* Footer */}
                                                    <div className="
            relative flex items-center gap-2
            mt-4 pt-3
            border-t border-[#393226]/70
        ">
                                                        <svg
                                                            className="w-3.5 h-3.5 text-[#b99a4b]"
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="1.8"
                                                        >
                                                            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                                                            <path d="m9 12 2 2 4-4" />
                                                        </svg>

                                                        <p className="text-[#858074] text-xs">
                                                            Please confirm the beneficiary details before proceeding.
                                                        </p>
                                                    </div>

                                                </div>
                                            )}


                                        </div>


                                        {/* Amount */}
                                        <div>
                                            <label className="block text-sm text-gray-300 mb-2">
                                                Transfer Amount
                                            </label>

                                            <div className="relative">
                                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#d8b45c] text-xl">
                                                    ₹
                                                </span>

                                                <input
                                                    type="number"
                                                    min="1"
                                                    step="0.01"
                                                    value={amount}
                                                    onChange={(e) => setAmount(e.target.value)}
                                                    placeholder="0.00"
                                                    className="w-full bg-[#11110f] border border-[#494133] rounded-xl py-4 pl-11 pr-4 text-2xl font-semibold text-white outline-none focus:border-[#d8b45c] placeholder:text-gray-600"
                                                    required
                                                />
                                            </div>

                                            <div className="flex flex-wrap gap-2 mt-3">
                                                {presets.map((value) => (
                                                    <button
                                                        type="button"
                                                        key={value}
                                                        onClick={() => setAmount(String(value))}
                                                        className="px-4 py-2 rounded-lg text-xs border border-[#494133] text-gray-300 hover:border-[#d8b45c] hover:text-[#d8b45c] transition"
                                                    >
                                                        + ₹{value.toLocaleString("en-IN")}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Description */}
                                        <div>
                                            <label className="block text-sm text-gray-300 mb-2">
                                                Transfer Note
                                            </label>

                                            <input
                                                type="text"
                                                maxLength={255}
                                                value={description}
                                                onChange={(e) => setDescription(e.target.value)}
                                                placeholder="What's this transfer for?"
                                                className="w-full bg-[#11110f] border border-[#494133] rounded-xl p-4 text-white outline-none focus:border-[#d8b45c] placeholder:text-gray-600"
                                            />
                                        </div>

                                        {error && (
                                            <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-3 text-sm">
                                                {error}
                                            </div>
                                        )}

                                        <button
                                            type="submit"
                                            disabled={accounts.length === 0}
                                            className="w-full cursor-pointer bg-[#d8b45c] hover:bg-[#ebca7b] disabled:opacity-40 disabled:cursor-not-allowed text-black font-semibold rounded-xl py-4 transition"
                                        >
                                            Review Transfer →
                                        </button>
                                    </form>
                                </>
                            )}

                            {/* Review */}
                            {step === 2 && (
                                <>
                                    <h2 className="text-xl font-semibold">Review Transfer</h2>
                                    <p className="text-sm text-gray-400 mt-1 mb-7">
                                        Please verify the details before confirming.
                                    </p>

                                    <div className="bg-[#11110f] border border-[#494133] rounded-xl p-5 space-y-5">
                                        <div className="flex justify-between gap-4">
                                            <span className="text-gray-400 text-sm">From Account</span>
                                            <span className="text-white text-sm text-right">
                                                {selectedAccount?.account_number || selectedAccount?.id}
                                            </span>
                                        </div>

                                        <div className="border-t border-[#393329]" />

                                        <div className="flex justify-between gap-4">
                                            <span className="text-gray-400 text-sm">
                                                Receiver Name
                                            </span>

                                            <span className="text-white text-sm text-right">
                                                {verifiedReceiver?.account_holder_name}
                                            </span>
                                        </div>

                                        <div className="border-t border-[#393329]" />

                                        <div className="flex justify-between gap-4">
                                            <span className="text-gray-400 text-sm">
                                                Receiver Account
                                            </span>

                                            <span className="text-white text-sm">
                                                {verifiedReceiver?.masked_account_number}
                                            </span>
                                        </div>

                                        <div className="border-t border-[#393329]" />

                                        <div className="flex justify-between gap-4">
                                            <span className="text-gray-400 text-sm">
                                                IFSC Code
                                            </span>

                                            <span className="text-white text-sm">
                                                {verifiedReceiver?.ifsc_code}
                                            </span>
                                        </div>

                                        <div className="border-t border-[#393329]" />

                                        <div className="flex justify-between gap-4">
                                            <span className="text-gray-400 text-sm">Description</span>
                                            <span className="text-white text-sm text-right">
                                                {description || "Personal Transfer"}
                                            </span>
                                        </div>

                                        <div className="border-t border-[#393329]" />

                                        <div className="flex justify-between items-center">
                                            <span className="text-gray-300">Transfer Amount</span>
                                            <span className="text-[#d8b45c] text-2xl font-semibold">
                                                ₹{formatCurrency(amount)}
                                            </span>
                                        </div>

                                        <div className="flex justify-between gap-4">
                                            <span className="text-gray-400 text-sm">
                                                Balance After Transfer
                                            </span>
                                            <span className="text-white text-sm">
                                                ₹{formatCurrency(balance - numericAmount)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="bg-[#d8b45c]/10 border border-[#d8b45c]/20 rounded-xl p-4 mt-5">
                                        <p className="text-[#d8b45c] text-sm font-medium">
                                            Security Check
                                        </p>
                                        <p className="text-gray-400 text-xs mt-1">
                                            Please verify the receiver account number and IFSC carefully.
                                            Transfers may not be reversible.
                                        </p>
                                    </div>

                                    {error && (
                                        <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl p-3 text-sm mt-4">
                                            {error}
                                        </div>
                                    )}


                                    {/* TRANSACTION PIN */}

                                    <div className="mt-6">

                                        <label className="block text-sm text-gray-300 mb-2">
                                            Enter 6-Digit Transaction PIN
                                        </label>

                                        <input
                                            type="password"
                                            inputMode="numeric"
                                            autoComplete="off"
                                            maxLength={6}
                                            value={transactionPin}
                                            onChange={(e) => {
                                                setTransactionPin(
                                                    e.target.value.replace(/\D/g, "")
                                                );
                                            }}
                                            placeholder="••••••"
                                            className="w-full bg-[#11110f] border border-[#494133] rounded-xl p-4 text-white text-center tracking-[0.8em] text-xl outline-none focus:border-[#d8b45c]"
                                        />

                                        <p className="text-gray-500 text-xs mt-2">
                                            Enter your secure transaction PIN to authorize this payment.
                                        </p>

                                    </div>






                                    <div className="flex flex-col sm:flex-row gap-3 mt-7">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setError("");
                                                setStep(1);
                                            }}
                                            disabled={loading}
                                            className="flex-1 cursor-pointer border border-[#494133] hover:border-[#d8b45c] text-white rounded-xl py-4 transition disabled:opacity-50"
                                        >
                                            ← Edit Details
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleTransfer}
                                            disabled={loading}
                                            className="flex-1 cursor-pointer bg-[#d8b45c] hover:bg-[#ebca7b] text-black font-semibold rounded-xl py-4 transition disabled:opacity-50"
                                        >
                                            {loading ? "Processing..." : "Confirm & Transfer"}
                                        </button>
                                    </div>
                                </>
                            )}

                            {/* Success */}
                            {step === 3 && (
                                <div className="text-center py-8">
                                    <div className="w-20 h-20 rounded-full bg-[#d8b45c]/15 border border-[#d8b45c]/40 flex items-center justify-center mx-auto text-4xl text-[#d8b45c]">
                                        ✓
                                    </div>

                                    <h2 className="text-2xl font-semibold mt-6">
                                        Transfer Successful!
                                    </h2>

                                    <p className="text-gray-400 text-sm mt-2">
                                        Your transfer request was completed successfully.
                                    </p>

                                    <div className="bg-[#11110f] border border-[#494133] rounded-xl p-5 mt-7 text-left space-y-4">
                                        <div className="text-center pb-4 border-b border-[#393329]">
                                            <p className="text-gray-400 text-sm">Amount Transferred</p>
                                            <p className="text-3xl text-[#d8b45c] font-semibold mt-2">
                                                ₹{formatCurrency(amount)}
                                            </p>
                                        </div>

                                        <div className="flex justify-between gap-4">
                                            <span className="text-gray-400 text-sm">Reference ID</span>
                                            <span className="text-white text-sm text-right break-all">
                                                {successData?.reference_id ||
                                                    successData?.transaction?.reference_id ||
                                                    "Check transaction history"}
                                            </span>
                                        </div>

                                        <div className="flex justify-between">
                                            <span className="text-gray-400 text-sm">Status</span>
                                            <span className="text-green-400 text-sm">Completed</span>
                                        </div>
                                    </div>

                                    <button
                                        onClick={resetTransfer}
                                        className="w-full cursor-pointer bg-[#d8b45c] hover:bg-[#bb973c] text-black font-semibold rounded-xl py-4 mt-7 transition"
                                    >
                                        Make Another Transfer
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Side panel */}
                    <div className="space-y-5">

                        {/* Balance card */}
                        <div className="bg-linear-to-br from-[#292317] to-[#171510] border border-[#66532e] rounded-2xl p-6">
                            <p className="text-gray-400 text-sm">Available Balance</p>

                            <h2 className="text-3xl font-semibold text-[#e4c574] mt-3">
                                ₹{formatCurrency(balance)}
                            </h2>

                            <p className="text-xs text-gray-500 mt-3">
                                {selectedAccount
                                    ? `Account ending ${String(
                                        selectedAccount.account_number || selectedAccount.id
                                    ).slice(-4)}`
                                    : "Select an account to view balance"}
                            </p>
                        </div>

                        {/* Security card */}
                        <div className="bg-[#191815] border border-[#393329] rounded-2xl p-6">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-[#d8b45c]/10 flex items-center justify-center text-[#d8b45c] text-xl">
                                    ♙
                                </div>
                                <div>
                                    <h3 className="font-medium">Secure Transfer</h3>
                                    <p className="text-xs text-gray-500">Protected session</p>
                                </div>
                            </div>

                            <div className="border-t border-[#393329] my-5" />

                            <ul className="space-y-3 text-sm text-gray-400">
                                <li>✓ Authenticated account access</li>
                                <li>✓ Server-side balance validation</li>
                                <li>✓ Atomic transaction processing</li>
                                <li>✓ Unique transaction reference</li>
                            </ul>
                        </div>

                        {/* Help card */}
                        <div className="bg-[#191815] border border-[#393329] rounded-2xl p-6">
                            <h3 className="font-medium text-[#d8b45c]">
                                Before You Transfer
                            </h3>

                            <p className="text-xs text-gray-400 leading-6 mt-3">
                                Double-check the receiver account ID and amount. Never share
                                your password or OTP with anyone. Only confirm transfers
                                that you have personally initiated.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

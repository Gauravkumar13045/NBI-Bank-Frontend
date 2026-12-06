
import React, { useEffect, useMemo, useState } from "react";
import {
    Smartphone,
    ArrowLeft,
    ArrowRight,
    Check,
    ShieldCheck,
    Zap,
    Wifi,
    Clock,
    CreditCard,
    CircleCheck,
    AlertCircle,
    RefreshCw,
} from "lucide-react";
import { apiUrl } from "../config/api";

const GOLD = "#D8B45C";

const OPERATORS = [
    { name: "Jio", logo: "/sim_logo/jio.com-1-logo-0.png" },
    { name: "Airtel", logo: "/sim_logo/airtel.in-1-logo-0.png" },
    { name: "Vi", logo: "/sim_logo/vi%20logo.webp" },
    { name: "BSNL", logo: "/sim_logo/bsnl%20logo.jpg" },
];

const CIRCLES = [
    "Andhra Pradesh",
    "Assam",
    "Bihar & Jharkhand",
    "Chennai",
    "Delhi NCR",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jammu & Kashmir",
    "Karnataka",
    "Kerala",
    "Kolkata",
    "Madhya Pradesh & Chhattisgarh",
    "Maharashtra & Goa",
    "Mumbai",
    "North East",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Tamil Nadu",
    "Uttar Pradesh East",
    "Uttar Pradesh West & Uttarakhand",
    "West Bengal",
];

const getPlanText = (value, fallback = "Not specified") => {
    if (typeof value === "string" || typeof value === "number") {
        return String(value);
    }

    if (Array.isArray(value)) {
        return value.map((item) => getPlanText(item, "")).filter(Boolean).join(", ");
    }

    if (value && typeof value === "object") {
        return Object.values(value)
            .map((item) => getPlanText(item, ""))
            .filter(Boolean)
            .join(", ") || fallback;
    }

    return fallback;
};

const normalizePlan = (plan, selectedOperator, index) => {
    if (!plan || typeof plan !== "object") {
        return null;
    }

    const rawPrice =
        plan.price ?? plan.amount ?? plan.recharge_amount ?? plan.cost;
    const price = Number(rawPrice);
    if (!Number.isFinite(price) || price <= 0) {
        return null;
    }

    const operator = getPlanText(
        plan.operator ?? plan.operator_name ?? plan.provider,
        selectedOperator
    );
    const category = getPlanText(
        plan.category ?? plan.plan_category ?? plan.type,
        "Prepaid"
    );

    return {
        id: String(
            plan.recharge_plan_id ??
            plan.id ??
            plan.plan_id ??
            plan.planId ??
            `${operator}-${category}-${index}`
        ),
        operator,
        category,
        price,
        validity: getPlanText(
            plan.validity ?? plan.validity_text ?? plan.duration ?? plan.validity_days
        ),
        data: getPlanText(
            plan.data ?? plan.data_benefit ?? plan.data_limit ?? plan.benefits
        ),
        calls: getPlanText(
            plan.calls ?? plan.voice ?? plan.call_benefit ?? plan.talktime
        ),
        sms: getPlanText(plan.sms ?? plan.sms_benefit),
        popular: Boolean(plan.popular ?? plan.is_popular),
        quoteToken: plan.recharge_quote ?? "",
    };
};

const getPlanList = (plans) => {
    if (Array.isArray(plans)) {
        return plans;
    }

    const candidates = [
        plans?.plans,
        plans?.data,
        plans?.results,
        plans?.data?.plans,
        plans?.data?.results,
    ];

    return candidates.find(Array.isArray) || [];
};

const STEPS = [
    "Mobile Number",
    "Operator",
    "Select Plan",
    "Payment",
    "Confirmation",
];

const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#151515] px-4 py-3 text-white outline-none transition focus:border-[#D8B45C]";

const buttonClass =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#D8B45C] px-5 py-3 font-semibold text-black transition hover:bg-[#e8c875] disabled:cursor-not-allowed disabled:opacity-40";

export default function MobileRecharge({
    accounts = [],
    onRecharge,
    onBack,
}) {
    const [step, setStep] = useState(1);
    const [mobile, setMobile] = useState("");
    const [operator, setOperator] = useState("");
    const [circle, setCircle] = useState("Bihar & Jharkhand");
    const [category, setCategory] = useState("");
    const [selectedPlan, setSelectedPlan] = useState(null);
    const [selectedAccount, setSelectedAccount] = useState("");
    const [pin, setPin] = useState("");
    const [loading, setLoading] = useState(false);
    const [plans, setPlans] = useState([]);
    const [plansLoading, setPlansLoading] = useState(false);
    const [planSearch, setPlanSearch] = useState("");
    const [planSort, setPlanSort] = useState("recommended");
    const [planPage, setPlanPage] = useState(1);
    const [error, setError] = useState("");
    const [result, setResult] = useState(null);
    const plansPerPage = 6;

    useEffect(() => {
        if (step !== 3 || !operator) {
            return undefined;
        }

        const controller = new AbortController();
        const query = new URLSearchParams({
            operator: operator.toLowerCase(),
            circle,
        });

        const fetchPlans = async () => {
            setPlans([]);
            setPlansLoading(true);
            setError("");

            try {
                const response = await fetch(
                    `${apiUrl("/api/mobile-recharge/plans")}?${query}`,
                    {
                        method: "GET",
                        credentials: "include",
                        signal: controller.signal,
                    }
                );
                const data = await response.json();

                if (!response.ok || data?.success !== true) {
                    throw new Error(
                        data?.error || "Unable to fetch recharge plans."
                    );
                }
                if (!Array.isArray(data.plans)) {
                    throw new Error("The server returned an invalid plans list.");
                }

                setPlans(data.plans);
            } catch (err) {
                if (!controller.signal.aborted) {
                    setError(err.message || "Unable to fetch recharge plans.");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setPlansLoading(false);
                }
            }
        };

        fetchPlans();
        return () => controller.abort();
    }, [circle, operator, step]);

    const operatorPlans = useMemo(
        () =>
            getPlanList(plans)
                .map((plan, index) => normalizePlan(plan, operator, index))
                .filter(
                    (plan) =>
                        plan &&
                        plan.operator.toLocaleLowerCase() ===
                        operator.toLocaleLowerCase()
                ),
        [operator, plans]
    );
    const categories = useMemo(
        () => [...new Set(operatorPlans.map((plan) => plan.category))],
        [operatorPlans]
    );
    const selectedCategory = categories.includes(category)
        ? category
        : categories[0];
    const filteredPlans = useMemo(() => {
        const query = planSearch.trim().toLocaleLowerCase();
        const matchingPlans = operatorPlans.filter((plan) => {
            if (plan.category !== selectedCategory) {
                return false;
            }
            if (!query) {
                return true;
            }
            return [
                plan.category,
                plan.validity,
                plan.data,
                plan.calls,
                plan.sms,
                plan.price,
            ].some((value) => String(value).toLocaleLowerCase().includes(query));
        });

        if (planSort === "price-low") {
            return matchingPlans.sort((left, right) => left.price - right.price);
        }
        if (planSort === "price-high") {
            return matchingPlans.sort((left, right) => right.price - left.price);
        }
        return matchingPlans.sort(
            (left, right) => Number(right.popular) - Number(left.popular)
        );
    }, [operatorPlans, planSearch, planSort, selectedCategory]);
    const totalPlanPages = Math.ceil(filteredPlans.length / plansPerPage);
    const currentPlanPage = Math.min(planPage, Math.max(totalPlanPages, 1));
    const visiblePlans = filteredPlans.slice(
        (currentPlanPage - 1) * plansPerPage,
        currentPlanPage * plansPerPage
    );

    const account = accounts.find(
        (item) =>
            String(item.id ?? item.account_id ?? item.account_number) ===
            String(selectedAccount)
    );

    const balance = Number(account?.balance ?? 0);

    const formatMoney = (amount) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(Number(amount || 0));

    const goNext = () => {
        setError("");
        setStep((current) => Math.min(current + 1, 5));
    };

    const goBack = () => {
        setError("");
        setStep((current) => Math.max(current - 1, 1));
    };

    const handleMobileContinue = () => {
        if (!/^[6-9]\d{9}$/.test(mobile)) {
            setError("Please enter a valid 10-digit Indian mobile number.");
            return;
        }
        goNext();
    };

    const handleOperatorContinue = () => {
        if (!operator || !circle) {
            setError("Please select your operator and circle.");
            return;
        }
        setSelectedPlan(null);
        goNext();
    };

    const handlePlanContinue = () => {
        if (!selectedPlan) {
            setError("Please select a recharge plan first.");
            return;
        }
        if (!selectedPlan.quoteToken) {
            setError("This plan cannot be verified for payment. Please choose another plan.");
            return;
        }
        goNext();
    };

    const handlePayment = async () => {
        setError("");

        if (!selectedAccount) {
            setError("Please select a bank account.");
            return;
        }

        if (!/^\d{6}$/.test(pin)) {
            setError("Enter your 6 digit transaction PIN.");
            return;
        }

        if (balance < selectedPlan.price) {
            setError("Insufficient account balance.");
            return;
        }

        if (typeof onRecharge !== "function") {
            setError(
                "Recharge API is not connected yet. Connect the backend before processing payment."
            );
            return;
        }

        try {
            setLoading(true);

            const response = await onRecharge({
                mobile_number: mobile,
                operator,
                circle,
                plan_id: selectedPlan.id,
                quote_token: selectedPlan.quoteToken,
                account_id: account.id ?? account.account_id,
                transaction_pin: pin,
            });

            if (response?.success === false) {
                throw new Error(response.message || "Recharge failed.");
            }

            setResult(response);
            setPin("");
            goNext();
        } catch (err) {
            setError(err.message || "Unable to complete recharge.");
        } finally {
            setLoading(false);
        }
    };

    const resetRecharge = () => {
        setStep(1);
        setMobile("");
        setOperator("");
        setCircle("Bihar & Jharkhand");
        setCategory("Popular");
        setSelectedPlan(null);
        setSelectedAccount("");
        setPin("");
        setPlanSearch("");
        setPlanSort("recommended");
        setPlanPage(1);
        setError("");
        setResult(null);
    };

    return (
        <div className="min-h-screen bg-[#090909] p-4 text-white md:p-7">
            <div className="mx-auto max-w-6xl">

                {/* Header */}
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        {onBack && (
                            <button
                                type="button"
                                onClick={onBack}
                                className="mb-4 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-[#D8B45C]"
                            >
                                <ArrowLeft size={16} />
                                Back to dashboard
                            </button>
                        )}
                        <div className="mb-2 flex items-center gap-2 text-sm text-[#D8B45C]">
                            <Smartphone size={17} />
                            NBI BANKING SERVICES
                        </div>
                        <h1 className="text-2xl font-bold md:text-3xl">
                            Mobile Recharge
                        </h1>
                        <p className="mt-2 text-sm text-gray-400">
                            Recharge your mobile with a simple and secure process.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#141414] px-4 py-3">
                        <ShieldCheck color={GOLD} size={19} />
                        <span className="text-sm text-gray-300">
                            Simulated Payment
                        </span>
                    </div>
                </div>

                {/* Stepper */}
                <div className="mb-8 overflow-x-auto rounded-2xl border border-white/10 bg-[#111111] p-4 md:p-6">
                    <div className="flex min-w-142.5 items-center">
                        {STEPS.map((label, index) => {
                            const number = index + 1;
                            const active = step === number;
                            const completed = step > number;

                            return (
                                <React.Fragment key={label}>
                                    <div className="flex flex-1 flex-col items-center gap-2">
                                        <div
                                            className={`flex h-9 w-9 items-center justify-center rounded-full border text-sm font-bold ${completed
                                                ? "border-[#D8B45C] bg-[#D8B45C] text-black"
                                                : active
                                                    ? "border-[#D8B45C] text-[#D8B45C]"
                                                    : "border-white/20 text-gray-500"
                                                }`}
                                        >
                                            {completed ? <Check size={17} /> : number}
                                        </div>
                                        <span
                                            className={`whitespace-nowrap text-xs ${active || completed
                                                ? "text-[#D8B45C]"
                                                : "text-gray-500"
                                                }`}
                                        >
                                            {label}
                                        </span>
                                    </div>

                                    {index !== STEPS.length - 1 && (
                                        <div
                                            className={`mb-5 h-px flex-1 ${completed ? "bg-[#D8B45C]" : "bg-white/10"
                                                }`}
                                        />
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </div>
                </div>

                <div className="mx-auto max-w-4xl">

                    {/* Main form */}
                    <div className="min-w-0 rounded-2xl border border-white/10 bg-[#111111] p-5 md:p-7">

                        {/* STEP 1 */}
                        {step === 1 && (
                            <div>
                                <div className="mb-6">
                                    <span className="text-sm text-[#D8B45C]">
                                        STEP 01 / 05
                                    </span>
                                    <h2 className="mt-2 text-xl font-semibold">
                                        Enter Mobile Number
                                    </h2>
                                    <p className="mt-2 text-sm text-gray-400">
                                        Enter the mobile number you want to recharge.
                                    </p>
                                </div>

                                <label className="mb-2 block text-sm text-gray-300">
                                    Mobile Number
                                </label>

                                <div className="flex overflow-hidden rounded-xl border border-white/10 bg-[#151515] focus-within:border-[#D8B45C]">
                                    <span className="flex items-center border-r border-white/10 px-4 text-gray-400">
                                        +91
                                    </span>
                                    <input
                                        type="tel"
                                        inputMode="numeric"
                                        maxLength={10}
                                        value={mobile}
                                        onChange={(e) => {
                                            setMobile(
                                                e.target.value.replace(/\D/g, "").slice(0, 10)
                                            );
                                            setError("");
                                        }}
                                        placeholder="Enter 10 digit mobile number"
                                        className="w-full bg-transparent px-4 py-4 text-white outline-none"
                                    />
                                </div>

                                <p className="mt-2 text-xs text-gray-500">
                                    {mobile.length}/10 digits
                                </p>

                                {error && (
                                    <ErrorMessage message={error} />
                                )}

                                <div className="mt-7 flex justify-end">
                                    <button
                                        onClick={handleMobileContinue}
                                        className={buttonClass}
                                    >
                                        Continue <ArrowRight size={17} />
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* STEP 2 */}
                        {step === 2 && (
                            <div>
                                <StepHeading
                                    number="02"
                                    title="Select Operator & Circle"
                                    subtitle="Choose your telecom operator and service area."
                                />

                                <label className="mb-3 block text-sm text-gray-300">
                                    Mobile Number
                                </label>

                                <div className="mb-6 flex items-center justify-between rounded-xl border border-white/10 bg-[#171717] p-4">
                                    <div className="flex items-center gap-3">
                                        <Smartphone color={GOLD} />
                                        <div>
                                            <p className="font-semibold">+91 {mobile}</p>
                                            <p className="text-xs text-gray-500">
                                                Recharge number
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setStep(1)}
                                        className="text-sm text-[#D8B45C]"
                                    >
                                        Change
                                    </button>
                                </div>

                                <label className="mb-3 block text-sm text-gray-300">
                                    Select Operator
                                </label>

                                <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {OPERATORS.map((item) => (
                                        <button
                                            key={item.name}
                                            onClick={() => {
                                                setOperator(item.name);
                                                setSelectedPlan(null);
                                                setCategory("");
                                                setPlanPage(1);
                                                setError("");
                                            }}
                                            aria-label={`Select ${item.name}`}
                                            aria-pressed={operator === item.name}
                                            className={`rounded-xl border p-4 transition ${operator === item.name
                                                ? "border-[#D8B45C] bg-[#D8B45C]/10"
                                                : "border-white/10 bg-[#171717] hover:border-white/30"
                                                }`}
                                        >
                                            <img
                                                src={item.logo}
                                                alt={item.name}
                                                className="mx-auto h-16 w-16 rounded-full bg-white object-contain p-1"
                                            />
                                            {operator === item.name && (
                                                <Check
                                                    size={15}
                                                    className="mx-auto mt-2 text-[#D8B45C]"
                                                />
                                            )}
                                        </button>
                                    ))}
                                </div>

                                <label className="mb-2 block text-sm text-gray-300">
                                    Select Circle / State
                                </label>

                                <select
                                    value={circle}
                                    onChange={(e) => setCircle(e.target.value)}
                                    className={inputClass}
                                >
                                    {CIRCLES.map((item) => (
                                        <option key={item} value={item}>
                                            {item}
                                        </option>
                                    ))}
                                </select>

                                {error && <ErrorMessage message={error} />}

                                <StepButtons
                                    onBack={goBack}
                                    onNext={handleOperatorContinue}
                                />
                            </div>
                        )}

                        {/* STEP 3 */}
                        {step === 3 && (
                            <div>
                                <StepHeading
                                    number="03"
                                    title="Choose Your Recharge Plan"
                                    subtitle={`${operator} plans for +91 ${mobile}`}
                                />

                                <div className="mb-5 flex flex-wrap gap-2">
                                    {categories.map(
                                        (item) => (
                                            <button
                                                key={item}
                                                onClick={() => {
                                                    setCategory(item);
                                                    setSelectedPlan(null);
                                                    setPlanPage(1);
                                                }}
                                                className={`rounded-full border px-4 py-2 text-sm transition ${selectedCategory === item
                                                    ? "border-[#D8B45C] bg-[#D8B45C] text-black"
                                                    : "border-white/10 bg-[#171717] text-gray-300"
                                                    }`}
                                            >
                                                {item}
                                            </button>
                                        )
                                    )}
                                </div>

                                <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto]">
                                    <input
                                        type="search"
                                        value={planSearch}
                                        onChange={(event) => {
                                            setPlanSearch(event.target.value);
                                            setPlanPage(1);
                                        }}
                                        placeholder="Search price, data, validity, calls or SMS"
                                        aria-label="Search recharge plans"
                                        className={inputClass}
                                    />
                                    <select
                                        value={planSort}
                                        onChange={(event) => {
                                            setPlanSort(event.target.value);
                                            setPlanPage(1);
                                        }}
                                        aria-label="Sort recharge plans"
                                        className={inputClass}
                                    >
                                        <option value="recommended">Recommended</option>
                                        <option value="price-low">Price: Low to high</option>
                                        <option value="price-high">Price: High to low</option>
                                    </select>
                                </div>

                                {plansLoading && (
                                    <p className="mb-4 flex items-center justify-center gap-2 rounded-xl bg-[#171717] p-5 text-sm text-gray-400">
                                        <RefreshCw size={16} className="animate-spin" />
                                        Loading live plans from NxtBytes...
                                    </p>
                                )}

                                <div className="grid gap-3 sm:grid-cols-2">
                                    {!plansLoading && visiblePlans.map((plan) => {
                                        const selected = selectedPlan?.id === plan.id;

                                        return (
                                            <button
                                                key={plan.id}
                                                onClick={() => {
                                                    setSelectedPlan(plan);
                                                    setError("");
                                                }}
                                                className={`relative rounded-xl border p-4 text-left transition ${selected
                                                    ? "border-[#D8B45C] bg-[#D8B45C]/10"
                                                    : "border-white/10 bg-[#171717] hover:border-white/30"
                                                    }`}
                                            >
                                                {plan.popular && (
                                                    <span className="absolute right-3 top-3 rounded-full bg-[#D8B45C]/15 px-2 py-1 text-[10px] font-semibold text-[#D8B45C]">
                                                        POPULAR
                                                    </span>
                                                )}

                                                <div className="mb-4 flex items-center justify-between">
                                                    <span className="text-sm text-gray-400">
                                                        {plan.category} Plan
                                                    </span>
                                                    {selected && (
                                                        <CircleCheck
                                                            size={19}
                                                            color={GOLD}
                                                        />
                                                    )}
                                                </div>

                                                <div className="mb-4 text-3xl font-bold text-[#D8B45C]">
                                                    {formatMoney(plan.price)}
                                                </div>

                                                <div className="space-y-3 border-t border-white/10 pt-4 text-sm">
                                                    <PlanDetail
                                                        icon={<Clock size={15} />}
                                                        label="Validity"
                                                        value={plan.validity}
                                                    />
                                                    <PlanDetail
                                                        icon={<Wifi size={15} />}
                                                        label="Data"
                                                        value={plan.data}
                                                    />
                                                    <PlanDetail
                                                        icon={<Smartphone size={15} />}
                                                        label="Calls"
                                                        value={plan.calls}
                                                    />
                                                    <PlanDetail
                                                        icon={<Zap size={15} />}
                                                        label="SMS"
                                                        value={plan.sms}
                                                    />
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>

                                {!plansLoading && !error && filteredPlans.length === 0 && (
                                    <p className="rounded-xl bg-[#171717] p-5 text-center text-sm text-gray-400">
                                        No plans match these filters. Try another category or search.
                                    </p>
                                )}

                                {!plansLoading && filteredPlans.length > 0 && (
                                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-400">
                                        <span>
                                            Showing {(currentPlanPage - 1) * plansPerPage + 1}–
                                            {Math.min(currentPlanPage * plansPerPage, filteredPlans.length)} of{" "}
                                            {filteredPlans.length} plans
                                        </span>
                                        <div className="flex items-center gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setPlanPage((page) => Math.max(1, page - 1))}
                                                disabled={currentPlanPage <= 1}
                                                className="rounded-lg border border-white/10 px-3 py-2 hover:border-[#D8B45C] disabled:opacity-40"
                                            >
                                                Previous
                                            </button>
                                            <span>Page {currentPlanPage} of {totalPlanPages}</span>
                                            <button
                                                type="button"
                                                onClick={() => setPlanPage((page) => Math.min(totalPlanPages, page + 1))}
                                                disabled={currentPlanPage >= totalPlanPages}
                                                className="rounded-lg border border-white/10 px-3 py-2 hover:border-[#D8B45C] disabled:opacity-40"
                                            >
                                                Next
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {error && <ErrorMessage message={error} />}

                                <div className="sticky bottom-0 z-10 -mx-5 -mb-5 mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#111111]/95 px-5 py-4 backdrop-blur md:-mx-7 md:-mb-7 md:px-7">
                                    <div className="min-w-0">
                                        {selectedPlan ? (
                                            <>
                                                <p className="text-xs text-gray-400">Selected plan</p>
                                                <p className="truncate font-semibold">
                                                    {selectedPlan.validity} · {selectedPlan.data}
                                                    <span className="ml-2 text-[#D8B45C]">
                                                        {formatMoney(selectedPlan.price)}
                                                    </span>
                                                </p>
                                            </>
                                        ) : (
                                            <p className="text-sm text-gray-400">Select a plan to continue.</p>
                                        )}
                                    </div>
                                    <div className="flex gap-3">
                                        <button
                                            onClick={goBack}
                                            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-gray-300 hover:bg-white/5"
                                        >
                                            <ArrowLeft size={16} /> Back
                                        </button>
                                        <button
                                            onClick={handlePlanContinue}
                                            disabled={!selectedPlan}
                                            className={buttonClass}
                                        >
                                            Continue <ArrowRight size={17} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* STEP 4 */}
                        {step === 4 && (
                            <div>
                                <StepHeading
                                    number="04"
                                    title="Payment Details"
                                    subtitle="Review your recharge and select your bank account."
                                />

                                <div className="mb-6 rounded-xl border border-white/10 bg-[#171717] p-4">
                                    <div className="mb-3 flex items-center gap-2 text-sm text-gray-400">
                                        <Smartphone size={17} color={GOLD} />
                                        Recharge Summary
                                    </div>
                                    <div className="space-y-3 text-sm">
                                        <SummaryRow label="Mobile Number" value={`+91 ${mobile}`} />
                                        <SummaryRow label="Operator" value={operator} />
                                        <SummaryRow label="Circle" value={circle} />
                                        <SummaryRow
                                            label="Plan"
                                            value={selectedPlan?.validity}
                                        />
                                        <div className="border-t border-white/10 pt-3">
                                            <SummaryRow
                                                label="Total Amount"
                                                value={formatMoney(selectedPlan?.price)}
                                                highlight
                                            />
                                        </div>
                                    </div>
                                </div>

                                <label className="mb-2 block text-sm text-gray-300">
                                    Select Bank Account
                                </label>

                                {accounts.length === 0 ? (
                                    <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4 text-sm text-yellow-200">
                                        No bank accounts were supplied to this component.
                                        Connect your dashboard account data to continue.
                                    </div>
                                ) : (
                                    <div className="mb-5 space-y-3">
                                        {accounts.map((item) => {
                                            const id = String(
                                                item.id ??
                                                item.account_id ??
                                                item.account_number
                                            );

                                            return (
                                                <button
                                                    key={id}
                                                    onClick={() => {
                                                        setSelectedAccount(id);
                                                        setError("");
                                                    }}
                                                    className={`flex w-full items-center justify-between rounded-xl border p-4 text-left ${selectedAccount === id
                                                        ? "border-[#D8B45C] bg-[#D8B45C]/10"
                                                        : "border-white/10 bg-[#171717]"
                                                        }`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <CreditCard color={GOLD} />
                                                        <div>
                                                            <p className="font-semibold">
                                                                {item.account_type || "Bank Account"}
                                                            </p>
                                                            <p className="text-xs text-gray-400">
                                                                {item.account_number || "Account"}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-xs text-gray-400">
                                                            Available Balance
                                                        </p>
                                                        <p className="font-semibold text-[#D8B45C]">
                                                            {formatMoney(item.balance)}
                                                        </p>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}

                                {selectedAccount && (
                                    <div className="mb-5 rounded-xl bg-[#171717] p-4">
                                        <SummaryRow
                                            label="Available Balance"
                                            value={formatMoney(balance)}
                                        />
                                        <SummaryRow
                                            label="Recharge Amount"
                                            value={formatMoney(selectedPlan?.price)}
                                        />
                                        <SummaryRow
                                            label="Balance After Payment"
                                            value={formatMoney(
                                                balance - (selectedPlan?.price || 0)
                                            )}
                                            highlight
                                        />
                                    </div>
                                )}

                                {onRecharge ? (
                                    <>
                                        <label className="mb-2 block text-sm text-gray-300">
                                            Transaction PIN
                                        </label>
                                        <input
                                            type="password"
                                            inputMode="numeric"
                                            maxLength={6}
                                            value={pin}
                                            onChange={(e) =>
                                                setPin(
                                                    e.target.value.replace(/\D/g, "").slice(0, 6)
                                                )
                                            }
                                            placeholder="Enter transaction PIN"
                                            className={inputClass}
                                        />

                                        <p className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                                            <ShieldCheck size={14} color={GOLD} />
                                            Your PIN is verified securely. This flow records a simulated debit only.
                                        </p>
                                    </>
                                ) : (
                                    <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4 text-sm leading-6 text-yellow-100">
                                        This payment is only a simulated bank debit. No
                                        telecom recharge will be sent without a live provider.
                                    </div>
                                )}

                                {error && <ErrorMessage message={error} />}

                                <div className="mt-7 flex flex-wrap justify-between gap-3">
                                    <button
                                        onClick={goBack}
                                        className="rounded-xl border border-white/10 px-5 py-3 text-gray-300 hover:bg-white/5"
                                        disabled={loading}
                                    >
                                        <span className="flex items-center gap-2">
                                            <ArrowLeft size={16} /> Back
                                        </span>
                                    </button>

                                    <button
                                        onClick={handlePayment}
                                        disabled={
                                            loading ||
                                            !onRecharge ||
                                            !selectedAccount ||
                                            pin.length !== 6
                                        }
                                        className={buttonClass}
                                    >
                                        {loading ? (
                                            <>
                                                <RefreshCw size={17} className="animate-spin" />
                                                Processing...
                                            </>
                                        ) : (
                                            <>
                                                {onRecharge
                                                    ? "Pay & Record Simulation"
                                                    : "Recharge unavailable"}
                                                <ArrowRight size={17} />
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* STEP 5 */}
                        {step === 5 && (
                            <div className="py-8 text-center">
                                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-green-500/30 bg-green-500/10">
                                    <Check size={38} className="text-green-400" />
                                </div>

                                <p className="text-sm font-semibold text-green-400">
                                    SIMULATED PAYMENT RECORDED
                                </p>

                                <h2 className="mt-3 text-2xl font-bold">
                                    Payment simulation complete
                                </h2>

                                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-400">
                                    The selected bank account and transaction history have
                                    been updated . No recharge was sent to the
                                    telecom operator.
                                </p>

                                <div className="mx-auto mt-7 max-w-md rounded-xl border border-white/10 bg-[#171717] p-5 text-left">
                                    <SummaryRow
                                        label="Mobile Number"
                                        value={`+91 ${mobile}`}
                                    />
                                    <SummaryRow label="Operator" value={operator} />
                                    <SummaryRow
                                        label="Amount"
                                        value={formatMoney(selectedPlan?.price)}
                                        highlight
                                    />
                                    <SummaryRow
                                        label="Reference"
                                        value={
                                            result?.reference_id ||
                                            result?.transaction_id ||
                                            "Awaiting reference"
                                        }
                                    />
                                    <SummaryRow
                                        label="Status"
                                        value={result?.status || "simulated"}
                                    />
                                </div>

                                <button
                                    onClick={resetRecharge}
                                    className={`${buttonClass} mt-7`}
                                >
                                    <RefreshCw size={17} />
                                    New Recharge
                                </button>
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
}

/* Reusable UI components */

function StepHeading({ number, title, subtitle }) {
    return (
        <div className="mb-6">
            <span className="text-sm text-[#D8B45C]">
                STEP {number} / 05
            </span>
            <h2 className="mt-2 text-xl font-semibold">{title}</h2>
            <p className="mt-2 text-sm text-gray-400">{subtitle}</p>
        </div>
    );
}

function StepButtons({ onBack, onNext }) {
    return (
        <div className="mt-7 flex justify-between gap-3 cursor-pointer">
            <button
                onClick={onBack}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-gray-300 hover:bg-white/5"
            >
                <ArrowLeft size={16} /> Back
            </button>

            <button onClick={onNext} className={buttonClass}>
                Continue <ArrowRight size={17} />
            </button>
        </div>
    );
}

function ErrorMessage({ message }) {
    return (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-300">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            {message}
        </div>
    );
}

function SummaryRow({ label, value, highlight = false }) {
    return (
        <div className="flex items-center justify-between gap-4 py-2">
            <span className="text-sm text-gray-400">{label}</span>
            <span
                className={`text-right text-sm ${highlight
                    ? "font-bold text-[#D8B45C]"
                    : "font-medium text-white"
                    }`}
            >
                {value ?? "-"}
            </span>
        </div>
    );
}

function PlanDetail({ icon, label, value }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-gray-400">
                {icon}
                {label}
            </span>
            <span className="text-right text-gray-200">{value}</span>
        </div>
    );
}


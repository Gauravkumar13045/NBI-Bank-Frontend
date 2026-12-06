
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiUrl } from "../config/api.js";

const CATEGORIES = [
    { id: "electricity", name: "Electricity", icon: "zap", description: "Electricity bills" },
    { id: "water", name: "Water", icon: "droplet", description: "Water supply" },
    { id: "gas", name: "Gas", icon: "flame", description: "Gas connection" },
    { id: "broadband", name: "Broadband", icon: "wifi", description: "Internet bills" },
    { id: "dth", name: "DTH / Cable", icon: "tv", description: "Television bills" },
    { id: "mobile_postpaid", name: "Mobile Postpaid", icon: "smartphone", description: "Mobile bills" },
    { id: "fastag", name: "FASTag", icon: "car", description: "FASTag recharge" },
    { id: "insurance", name: "Insurance", icon: "shield", description: "Insurance premium" },
    { id: "municipal_tax", name: "Municipal Tax", icon: "building", description: "Property tax" },
];

const BILLERS = {
    electricity: [
        { id: "nbpdcl", name: "North Bihar Power Distribution Co. (NBPDCL)", short: "NBPDCL" },
        { id: "sbpdcl", name: "South Bihar Power Distribution Co. (SBPDCL)", short: "SBPDCL" },
        { id: "tata_power_mumbai", name: "Tata Power - Mumbai", short: "TATAPOWER" },
        { id: "adani_elc", name: "Adani Electricity - Mumbai", short: "ADANIELC" },
        { id: "bses_rdo", name: "BSES Rajdhani Power - Delhi", short: "BSES-RDO" },
        { id: "bses_yamuna", name: "BSES Yamuna Power - Delhi", short: "BSES-YAMUNA" },
        { id: "tp_ddl", name: "Tata Power Delhi Distribution", short: "TPDDL" },
        { id: "msedcl", name: "MSEDCL - Maharashtra", short: "MSEDCL" },
        { id: "uppcl", name: "UP Power Corporation (UPPCL)", short: "UPPCL" },
        { id: "tangedco", name: "TANGEDCO - Tamil Nadu", short: "TANGEDCO" },
        { id: "kseb", name: "KSEB - Kerala", short: "KSEB" },
        { id: "apspdcl", name: "APSPDCL - Andhra Pradesh", short: "APSPDCL" },
        { id: "tgspdcl", name: "TGSPDCL - Telangana", short: "TGSPDCL" },
        { id: "bescom", name: "BESCOM - Bengaluru", short: "BESCOM" },
        { id: "wbsedcl", name: "WBSEDCL - West Bengal", short: "WBSEDCL" },
        { id: "gspc", name: "Gujarat State Power Corp (UGVCL)", short: "UGVCL" },
    ],

    water: [
        { id: "djb", name: "Delhi Jal Board", short: "DJB" },
        { id: "bwssm", name: "Municipal Corp. Water Supply - Mumbai", short: "BWSSM" },
        { id: "bwssb", name: "Bangalore Water Supply (BWSSB)", short: "BWSSB" },
        { id: "cmw", name: "Chennai Metro Water Supply", short: "CMWSB" },
        { id: "hmws_sb", name: "Hyderabad Municipal Water (HMWS&SB)", short: "HMWS&SB" },
        { id: "pmc_water", name: "Pune Municipal Corporation Water", short: "PMC-WATER" },
        { id: "smc_water", name: "Surat Municipal Corporation Water", short: "SMC-WATER" },
        { id: "amc_water", name: "Ahmedabad Municipal Water (AMWS)", short: "AMWS" },
        { id: "jnnl", name: "Jaipur Jal Nigam Limited (JNNL)", short: "JNNL" },
        { id: "cwsd", name: "Chandigarh Water Supply Dept.", short: "CWSB" },
    ],

    gas: [
        { id: "indane", name: "Indane Gas (IOCL)", short: "INDANE" },
        { id: "hp_gas", name: "HP Gas (HPCL)", short: "HPGAS" },
        { id: "bharat_gas", name: "Bharat Gas (BPCL)", short: "BHARATGAS" },
        { id: "mgl", name: "Mahanagar Gas Ltd - Mumbai", short: "MGL" },
        { id: "igl", name: "Indraprastha Gas Ltd - Delhi", short: "IGL" },
        { id: "gujarat_gas", name: "Gujarat Gas Ltd", short: "GUJGAS" },
        { id: "green_gas", name: "Green Gas Ltd - Rajasthan", short: "GREENGAS" },
        { id: "adani_total", name: "Adani Total Gas", short: "ATGL" },
        { id: "wbpgcl", name: "WBPGCL - West Bengal", short: "WBPGCL" },
        { id: "kerala_gas", name: "Kerala State Gas", short: "KGTL" },
        { id: "assam_gas", name: "Assam Gas Co. Ltd", short: "AGCL" },
    ],

    broadband: [
        { id: "airtel_broadband", name: "Airtel Xstream Fiber", short: "AIRTEL-BB" },
        { id: "jio_fiber", name: "JioFiber", short: "JIOFIBER" },
        { id: "act", name: "ACT Fibernet", short: "ACT" },
        { id: "tata_play_fiber", name: "Tata Play Fiber", short: "TPF" },
        { id: "excitel", name: "Excitel Broadband", short: "EXCITEL" },
        { id: "hathway", name: "Hathway Broadband", short: "HATHWAY" },
        { id: "bsnl_broadband", name: "BSNL Broadband", short: "BSNL-BB" },
        { id: "vi_broadband", name: "Vi (Vodafone Idea) Broadband", short: "VI-BB" },
        { id: "railtel", name: "RailTel Broadband", short: "RAILTEL" },
        { id: "genus", name: "Genus Data Networks", short: "GENUS" },
        { id: "you_broadband", name: "YOU Broadband", short: "YOU" },
    ],

    dth: [
        { id: "tata_play", name: "Tata Play (formerly Tata Sky)", short: "TATAPLAY" },
        { id: "airtel_dth", name: "Airtel Digital TV", short: "AIRTEL-DTH" },
        { id: "dish_tv", name: "Dish TV", short: "DISHTV" },
        { id: "sun_direct", name: "Sun Direct", short: "SUNDIRECT" },
        { id: "dd_free_dish", name: "DD Free Dish", short: "DDFREEDISH" },
    ],

    mobile_postpaid: [
        { id: "airtel_postpaid", name: "Airtel Postpaid", short: "AIRTEL-PP" },
        { id: "jio_postpaid", name: "Jio Postpaid", short: "JIO-PP" },
        { id: "vi_postpaid", name: "Vi Postpaid (Vodafone Idea)", short: "VI-PP" },
        { id: "bsnl_postpaid", name: "BSNL Postpaid", short: "BSNL-PP" },
    ],

    fastag: [
        { id: "icici_fastag", name: "ICICI Bank FASTag", short: "ICICI-FT" },
        { id: "hdfc_fastag", name: "HDFC Bank FASTag", short: "HDFC-FT" },
        { id: "paytm_fastag", name: "Paytm FASTag", short: "PAYTM-FT" },
        { id: "airtel_fastag", name: "Airtel Payments Bank FASTag", short: "AIRTEL-FT" },
        { id: "idfc_fastag", name: "IDFC FIRST Bank FASTag", short: "IDFC-FT" },
        { id: "axis_fastag", name: "Axis Bank FASTag", short: "AXIS-FT" },
        { id: "kotak_fastag", name: "Kotak Bank FASTag", short: "KOTAK-FT" },
        { id: "iocl_fastag", name: "Indian Oil (Petal) FASTag", short: "IOCL-FT" },
    ],

    insurance: [
        { id: "lic", name: "LIC of India", short: "LIC" },
        { id: "sbi_life", name: "SBI Life Insurance", short: "SBILIFE" },
        { id: "hdfc_life", name: "HDFC Life Insurance", short: "HDFCLIFE" },
        { id: "icici_prulife", name: "ICICI Prudential Life", short: "ICICIPRU" },
        { id: "tata_aia", name: "Tata AIA Life Insurance", short: "TATAAIA" },
        { id: "max_life", name: "Max Life Insurance", short: "MAXLIFE" },
        { id: "bajaj_allianz_life", name: "Bajaj Allianz Life", short: "BAJAJ-LIFE" },
        { id: "star_health", name: "Star Health Insurance", short: "STARHEALTH" },
        { id: "hdfc_ergo", name: "HDFC ERGO General", short: "HDFCERGO" },
        { id: "icici_lombard", name: "ICICI Lombard General", short: "ICICILON" },
        { id: "care_health", name: "Care Health Insurance", short: "CAREHEALTH" },
        { id: "niva_bupa", name: "Niva Bupa Health Insurance", short: "NIVABUPA" },
    ],

    municipal_tax: [
        { id: "mcgm", name: "MCGM - Mumbai Municipal Tax", short: "MCGM" },
        { id: "mcd", name: "Municipal Corporation of Delhi (MCD)", short: "MCD" },
        { id: "bbmp", name: "BBMP - Bengaluru", short: "BBMP" },
        { id: "gcc", name: "Greater Chennai Corporation", short: "GCC" },
        { id: "ghmc", name: "GHMC - Hyderabad", short: "GHMC" },
        { id: "pmc_tax", name: "Pune Municipal Corporation Tax", short: "PMC-TAX" },
        { id: "nmc", name: "Nagpur Municipal Corporation", short: "NMC" },
        { id: "amc", name: "Ahmedabad Municipal Corporation", short: "AMC" },
        { id: "smc", name: "Surat Municipal Corporation", short: "SMC" },
        { id: "jmc", name: "Jaipur Municipal Corporation", short: "JMC" },
        { id: "kmc", name: "Kolkata Municipal Corporation", short: "KMC" },
        { id: "patna_mc", name: "Patna Municipal Corporation", short: "PMC-PATNA" },
    ],
};

function Icon({ name, size = 22, className = "" }) {
    const common = {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.8,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        className,
        "aria-hidden": true,
    };

    const paths = {
        zap: <path d="m13 2-3 9h7l-6 11 2-9H6l7-11Z" />,
        droplet: <path d="M12 2.5S5 10 5 15a7 7 0 0 0 14 0c0-5-7-12.5-7-12.5Z" />,
        flame: <path d="M12 22c4 0 7-3 7-7 0-3-2-5-4-7 0 4-2 5-2 5 0-5-3-9-3-9 0 5-5 8-5 13a7 7 0 0 0 7 5Z" />,
        wifi: <><path d="M5 9a11 11 0 0 1 14 0" /><path d="M8 12a7 7 0 0 1 8 0" /><path d="M11 15a2 2 0 0 1 2 0" /><path d="M12 19h.01" /></>,
        tv: <><rect x="3" y="5" width="18" height="13" rx="2" /><path d="m8 22 4-4 4 4M8 9h8" /></>,
        smartphone: <><rect x="6" y="2" width="12" height="20" rx="2" /><path d="M11 18h2" /></>,
        car: <><path d="m5 11 2-5h10l2 5" /><path d="M3 11h18l-1 8H4l-1-8Z" /><path d="M7 15h.01M17 15h.01M6 19v2M18 19v2" /></>,
        shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
        building: <><path d="M3 21h18M5 21V7l7-4 7 4v14M9 10h1M14 10h1M9 14h1M14 14h1M10 21v-3h4v3" /></>,
        receipt: <><path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Z" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
        search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
        arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
        lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
        check: <path d="m5 12 4 4L19 6" />,
        calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
        clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
        bank: <><path d="m3 9 9-6 9 6H3ZM5 10v8M9 10v8M15 10v8M19 10v8M3 21h18M2 18h20" /></>,
        shieldcheck: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    };

    return <svg {...common}>{paths[name] || paths.receipt}</svg>;
}

function SectionTitle({ icon, children, action }) {
    return (
        <div className="flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-3">
                <span className="text-[#d8b45c]"><Icon name={icon} size={21} /></span>
                <h2 className="text-white font-semibold text-base sm:text-lg">{children}</h2>
            </div>
            {action}
        </div>
    );
}

function Panel({ children, className = "" }) {
    return (
        <section className={`rounded-2xl border border-[#594725]/60 bg-linear-to-br from-[#15130f] via-[#0c0b09] to-[#090909] shadow-[0_12px_35px_rgba(0,0,0,0.22)] ${className}`}>
            {children}
        </section>
    );
}

function FieldLabel({ children }) {
    return <label className="block text-sm font-medium text-[#c7b995] mb-2">{children}</label>;
}

function formatMoney(value) {
    return Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export default function PayBills({ onBack }) {
    const [selectedCategory, setSelectedCategory] = useState("electricity");
    const [selectedBiller, setSelectedBiller] = useState("");
    const [consumerNumber, setConsumerNumber] = useState("");
    const [bill, setBill] = useState(null);

    const [accounts, setAccounts] = useState([]);
    const [selectedAccount, setSelectedAccount] = useState("");

    const [loading, setLoading] = useState(false);
    const [accountsLoading, setAccountsLoading] = useState(true);
    const [error, setError] = useState("");
    const [pin, setPin] = useState("");

    const [recentPayments, setRecentPayments] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    const [showPin, setShowPin] = useState(false);

    const selectedBillerData = useMemo(
        () => (BILLERS[selectedCategory] || []).find((item) => item.id === selectedBiller),
        [selectedCategory, selectedBiller]
    );

    const currentAccount = accounts.find(
        (account) => String(account.id) === String(selectedAccount)
    );

    const amount = Number(bill?.amount || 0);
    const convenienceFee = bill ? 0 : 0;
    const totalAmount = amount + convenienceFee;

    useEffect(() => {
        let active = true;

        const loadAccounts = async () => {
            setAccountsLoading(true);

            try {
                const response = await fetch(apiUrl("/api/accounts"), {
                    credentials: "include",
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || "Unable to load accounts.");
                }

                if (active) {
                    const list = Array.isArray(data) ? data : data.accounts || [];
                    setAccounts(list);

                    const defaultAccount = list.find(
                        (account) => account.account_status === "active"
                    ) || list[0];

                    if (defaultAccount) setSelectedAccount(String(defaultAccount.id));
                }
            } catch (err) {
                if (active) setError(err.message);
            } finally {
                if (active) setAccountsLoading(false);
            }
        };

        loadAccounts();

        return () => {
            active = false;
        };
    }, []);

    const fetchBill = async (event) => {
        event.preventDefault();
        setError("");
        setBill(null);
        setPin("");

        if (!selectedBiller || !consumerNumber.trim()) {
            setError("Please select a biller and enter your consumer number.");
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(apiUrl("/api/bills/fetch"), {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    category: selectedCategory,
                    biller_id: selectedBiller,
                    consumer_number: consumerNumber.trim(),
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to fetch bill.");
            }

            if (!data.bill) {
                throw new Error("Bill details were not returned by the server.");
            }

            setBill(data.bill);
        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    const loadRecentPayments = useCallback(async () => {
        setHistoryLoading(true);

        try {
            const response = await fetch(apiUrl("/api/bills/history"), {
                credentials: "include",
            });

            if (!response.ok) return;

            const data = await response.json();
            setRecentPayments(data.payments || []);
        } catch {
            // History will remain empty until its backend endpoint is available.
        } finally {
            setHistoryLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            loadRecentPayments();
        }, 0);

        return () => window.clearTimeout(timer);
    }, [loadRecentPayments]);

    const chooseCategory = (category) => {
        setSelectedCategory(category);
        setSelectedBiller("");
        setConsumerNumber("");
        setBill(null);
        setPin("");
        setError("");
    };

    const paymentReady =
        Boolean(bill) &&
        Boolean(currentAccount) &&
        currentAccount?.account_status === "active" &&
        Number(currentAccount?.balance || 0) >= totalAmount;

    const accountBalance = Number(currentAccount?.balance || 0);

    return (
        <div className="min-h-full text-white pb-10 space-y-6 sm:space-y-7">

            {/* Top heading */}
            <div className="flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-5">

                <div>
                    <button
                        type="button"
                        onClick={onBack}
                        className="inline-flex items-center gap-2 text-sm text-[#d8b45c] hover:text-[#f3d486] transition mb-5"
                    >
                        <span className="text-lg">←</span>
                        Back to Dashboard
                    </button>

                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border border-[#a9873e]/60 bg-linear-to-br from-[#d8b45c]/20 to-[#d8b45c]/5 flex items-center justify-center text-[#e9c66f] shadow-[0_0_25px_rgba(216,180,92,0.10)]">
                            <Icon name="receipt" size={32} />
                        </div>

                        <div>
                            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-transparent bg-clip-text bg-linear-to-r from-[#f5d889] via-[#d8b45c] to-[#a98236]">
                                Pay Bills
                            </h1>
                            <p className="text-gray-400 text-sm sm:text-base mt-1">
                                Manage and pay your bills securely with NBI.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="relative overflow-hidden rounded-2xl border border-[#8f7135]/70 bg-linear-to-r from-[#241b0b] via-[#171208] to-[#0b0a08] p-5 sm:p-6 min-w-0 2xl:min-w-82.5">
                    <div className="absolute -right-8 -top-12 w-40 h-40 rounded-full bg-[#d8b45c]/10 blur-3xl" />
                    <div className="relative flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-[#d8b45c]/15 flex items-center justify-center text-[#e6bd5f]">
                            <Icon name="shieldcheck" size={29} />
                        </div>
                        <div>
                            <h3 className="text-[#edc96e] font-bold text-lg">Easy Bill Payments</h3>
                            <p className="text-gray-400 text-sm mt-1">Quick · Secure · Hassle-Free</p>
                        </div>
                    </div>
                    <div className="absolute right-4 bottom-2 text-[#d8b45c]/10">
                        <Icon name="bank" size={72} />
                    </div>
                </div>
            </div>

            {/* Steps */}
            <div className="rounded-2xl border border-[#594725]/50 bg-[#0d0c0a] p-4 sm:p-5">
                <div className="flex items-center justify-between relative">
                    <div className="absolute left-[8%] right-[8%] top-5 h-px bg-[#554322]" />
                    {["Select Category", "Enter Details", "Review & Pay", "Success"].map((step, index) => {
                        const activeStep = bill ? 2 : selectedBiller ? 1 : 0;
                        const completed = index < activeStep;
                        const active = index === activeStep;

                        return (
                            <div key={step} className="relative z-10 flex flex-col items-center gap-2 flex-1">
                                <div className={`w-9 h-9 rounded-full flex items-center justify-center border text-sm font-bold transition
                                    ${completed ? "bg-[#d8b45c] text-black border-[#d8b45c]" :
                                        active ? "bg-[#d8b45c] text-black border-[#f2d17b] shadow-[0_0_18px_rgba(216,180,92,0.3)]" :
                                            "bg-[#15120c] text-[#a88b4d] border-[#745a2b]"}`}>
                                    {completed ? <Icon name="check" size={17} /> : index + 1}
                                </div>
                                <span className={`text-[10px] sm:text-xs text-center ${active || completed ? "text-[#e7c36c]" : "text-gray-500"}`}>
                                    {step}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Category section */}
            <Panel className="p-4 sm:p-6">
                <SectionTitle icon="receipt">
                    Select Bill Category
                </SectionTitle>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {CATEGORIES.map((category) => {
                        const active = selectedCategory === category.id;

                        return (
                            <button
                                type="button"
                                key={category.id}
                                onClick={() => chooseCategory(category.id)}
                                className={`group relative min-h-28 rounded-xl border p-4 flex flex-col items-center justify-center gap-3 transition-all duration-300
                                    ${active
                                        ? "border-[#d8b45c] bg-linear-to-b from-[#d8b45c]/20 to-[#d8b45c]/5 shadow-[0_0_20px_rgba(216,180,92,0.12)]"
                                        : "border-[#51432a]/70 bg-[#0a0908] hover:border-[#c19b4b]/80 hover:bg-[#d8b45c]/5"
                                    }`}
                            >
                                {active && (
                                    <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#d8b45c] text-black flex items-center justify-center">
                                        <Icon name="check" size={13} />
                                    </span>
                                )}

                                <span className={`transition-transform duration-300 group-hover:-translate-y-1 ${active ? "text-[#f1cb6b]" : "text-[#c5a34e]"}`}>
                                    <Icon name={category.icon} size={29} />
                                </span>

                                <span className={`text-xs sm:text-sm font-medium text-center ${active ? "text-[#f0d58e]" : "text-gray-300"}`}>
                                    {category.name}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </Panel>

            {/* Main columns */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">

                {/* Biller form */}
                <Panel className="xl:col-span-4 p-5 sm:p-6">
                    <SectionTitle icon="bank">
                        Select Biller & Enter Details
                    </SectionTitle>

                    <form onSubmit={fetchBill} className="space-y-5">

                        <div>
                            <FieldLabel>Select Biller</FieldLabel>

                            <div className="relative">
                                <select
                                    value={selectedBiller}
                                    onChange={(e) => {
                                        setSelectedBiller(e.target.value);
                                        setBill(null);
                                        setError("");
                                    }}
                                    className="w-full appearance-none rounded-xl border border-[#594725] bg-[#100e0a] text-white py-4 pl-4 pr-11 text-sm outline-none focus:border-[#d8b45c] focus:ring-2 focus:ring-[#d8b45c]/10 transition"
                                >
                                    <option value="">Choose your biller</option>
                                    {(BILLERS[selectedCategory] || []).map((biller) => (
                                        <option key={biller.id} value={biller.id}>
                                            {biller.name}
                                        </option>
                                    ))}
                                </select>
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[#d8b45c] pointer-events-none">⌄</span>
                            </div>
                        </div>

                        {selectedBillerData && (
                            <div className="flex items-center gap-3 rounded-xl border border-[#594725]/60 bg-[#d8b45c]/5 p-3">
                                <div className="w-11 h-11 rounded-lg bg-[#d8b45c]/15 text-[#e8c66e] flex items-center justify-center font-bold text-xs">
                                    {selectedBillerData.short}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-sm text-white font-medium truncate">{selectedBillerData.name}</p>
                                    <p className="text-xs text-gray-500 mt-1">Selected biller</p>
                                </div>
                                <span className="ml-auto text-[#d8b45c]"><Icon name="check" size={18} /></span>
                            </div>
                        )}

                        <div>
                            <FieldLabel>Consumer / Account Number</FieldLabel>
                            <div className="relative">
                                <input
                                    value={consumerNumber}
                                    onChange={(e) => {
                                        setConsumerNumber(e.target.value);
                                        setBill(null);
                                        setError("");
                                    }}
                                    placeholder="Enter consumer number"
                                    autoComplete="off"
                                    className="w-full rounded-xl border border-[#594725] bg-[#100e0a] text-white py-4 pl-4 pr-12 text-sm outline-none placeholder:text-gray-600 focus:border-[#d8b45c] focus:ring-2 focus:ring-[#d8b45c]/10 transition"
                                />
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[#d8b45c]">
                                    <Icon name="receipt" size={20} />
                                </span>
                            </div>
                            <p className="text-xs text-gray-600 mt-2">Enter the consumer number printed on your bill.</p>
                        </div>

                        {error && (
                            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full flex items-center justify-center gap-3 rounded-xl py-4 font-bold text-[#171108] bg-linear-to-r from-[#c59a3e] via-[#e7c366] to-[#c99d43] hover:brightness-110 active:scale-[0.99] transition disabled:opacity-60 disabled:cursor-not-allowed shadow-[0_5px_20px_rgba(216,180,92,0.12)]"
                        >
                            {loading ? (
                                <>
                                    <span className="w-5 h-5 rounded-full border-2 border-black/30 border-t-black animate-spin" />
                                    Fetching Bill...
                                </>
                            ) : (
                                <>
                                    <Icon name="search" size={19} />
                                    Fetch Bill
                                </>
                            )}
                        </button>

                        <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
                            <Icon name="lock" size={14} />
                            Your information is protected
                        </div>
                    </form>
                </Panel>

                {/* Bill details */}
                <Panel className="xl:col-span-4 p-5 sm:p-6">
                    <SectionTitle icon="receipt">
                        Bill Details
                        {bill && <span className="text-[10px] rounded-full border border-green-500/30 bg-green-500/10 text-green-400 px-2 py-1">Fetched</span>}
                    </SectionTitle>

                    {bill ? (
                        <div className="space-y-5">
                            <div className="flex items-center gap-3">
                                <div className="w-14 h-14 rounded-xl border border-[#8d713c] bg-[#d8b45c]/10 flex items-center justify-center text-[#e4c16b] font-bold text-xs">
                                    {selectedBillerData?.short || "NBI"}
                                </div>
                                <div>
                                    <p className="text-white font-semibold">{bill.customer_name}</p>
                                    <p className="text-gray-500 text-xs mt-1">{selectedBillerData?.name}</p>
                                </div>
                            </div>

                            <div className="h-px bg-[#51432a]/70" />

                            <div className="space-y-4">
                                <div>
                                    <p className="text-xs text-gray-500 mb-1">Consumer Number</p>
                                    <p className="text-sm font-medium text-white">{bill.consumer_number || consumerNumber}</p>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-xs text-gray-500 mb-1">Bill Period</p>
                                        <p className="text-sm text-gray-200">{bill.bill_period || "—"}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 mb-1">Due Date</p>
                                        <p className="text-sm text-gray-200 flex items-center gap-1">
                                            <Icon name="calendar" size={14} />
                                            {bill.due_date || "—"}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-xl border border-[#987839]/60 bg-linear-to-r from-[#2b210e] to-[#171208] p-4 flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-xs text-[#c5ad79]">Bill Amount</p>
                                    <p className="text-xs text-gray-500 mt-1">Total outstanding</p>
                                </div>
                                <p className="text-xl sm:text-2xl font-bold text-[#f0ca70]">
                                    ₹{formatMoney(bill.amount)}
                                </p>
                            </div>

                            <p className="text-[11px] text-gray-500 flex items-start gap-2">
                                <Icon name="shield" size={14} />
                                Bill details are provided by the configured bill-fetch service.
                            </p>
                        </div>
                    ) : (
                        <div className="min-h-71.25 flex flex-col items-center justify-center text-center px-4">
                            <div className="w-20 h-20 rounded-2xl border border-[#594725]/60 bg-[#d8b45c]/5 flex items-center justify-center text-[#a98742] mb-5">
                                <Icon name="receipt" size={37} />
                            </div>
                            <h3 className="text-white font-medium">No Bill Fetched Yet</h3>
                            <p className="text-sm text-gray-500 max-w-57.5 mt-2 leading-6">
                                Select a biller and enter your consumer number to view your bill details here.
                            </p>
                        </div>
                    )}
                </Panel>

                {/* Payment review */}
                <Panel className="xl:col-span-4 p-5 sm:p-6">
                    <SectionTitle icon="shieldcheck">
                        Payment Review
                    </SectionTitle>

                    <div className="space-y-5">
                        <div>
                            <FieldLabel>Pay From Account</FieldLabel>

                            <div className="relative">
                                <select
                                    value={selectedAccount}
                                    onChange={(e) => setSelectedAccount(e.target.value)}
                                    disabled={accountsLoading || !accounts.length}
                                    className="w-full appearance-none rounded-xl border border-[#594725] bg-[#100e0a] text-white py-4 px-4 pr-10 text-sm outline-none focus:border-[#d8b45c] disabled:opacity-50"
                                >
                                    {accountsLoading ? (
                                        <option>Loading accounts...</option>
                                    ) : accounts.length ? (
                                        accounts.map((account) => (
                                            <option key={account.id} value={account.id}>
                                                {account.account_type} Account (****{String(account.account_number).slice(-4)})
                                            </option>
                                        ))
                                    ) : (
                                        <option value="">No accounts available</option>
                                    )}
                                </select>
                                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[#d8b45c] pointer-events-none">⌄</span>
                            </div>
                        </div>

                        <div className="rounded-xl border border-[#594725]/60 bg-[#d8b45c]/5 p-4">
                            <div className="flex justify-between items-center gap-3">
                                <div>
                                    <p className="text-xs text-gray-500">Available Balance</p>
                                    <p className="text-lg font-bold text-[#e9c66f] mt-1">
                                        {accountsLoading ? "Loading..." : `₹${formatMoney(accountBalance)}`}
                                    </p>
                                </div>
                                <div className="w-10 h-10 rounded-xl bg-[#d8b45c]/10 flex items-center justify-center text-[#d8b45c]">
                                    <Icon name="bank" size={22} />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3 text-sm">
                            <div className="flex justify-between gap-3">
                                <span className="text-gray-400">Bill Amount</span>
                                <span className="text-white">₹{formatMoney(amount)}</span>
                            </div>
                            <div className="flex justify-between gap-3">
                                <span className="text-gray-400">Convenience Fee</span>
                                <span className="text-[#e9c66f]">₹{formatMoney(convenienceFee)}</span>
                            </div>
                            <div className="h-px bg-[#594725]/70" />
                            <div className="flex justify-between items-center gap-3">
                                <span className="text-[#e9c66f] font-semibold">Total Amount</span>
                                <span className="text-xl font-bold text-[#f0ca70]">₹{formatMoney(totalAmount)}</span>
                            </div>
                        </div>

                        <div>
                            <FieldLabel>Transaction PIN</FieldLabel>
                            <div className="relative">
                                <input
                                    type={showPin ? "text" : "password"}
                                    value={pin}
                                    onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                    placeholder="Enter transaction PIN"
                                    maxLength={6}
                                    inputMode="numeric"
                                    disabled={!bill}
                                    className="w-full rounded-xl border border-[#594725] bg-[#100e0a] text-white py-4 px-4 pr-12 text-sm tracking-[0.35em] outline-none focus:border-[#d8b45c] disabled:opacity-40 placeholder:tracking-normal"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPin(!showPin)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-[#d8b45c]"
                                >
                                    {showPin ? "Hide" : "Show"}
                                </button>
                            </div>
                            <p className="text-[11px] text-gray-600 mt-2">
                                Payment authorization will be connected to your secure PIN API.
                            </p>
                        </div>

                        <button
                            type="button"
                            disabled={!paymentReady || pin.length !== 6}
                            title="Payment processing will be enabled after backend integration"
                            className="w-full rounded-xl py-4 flex items-center justify-center gap-2 font-bold text-black bg-linear-to-r from-[#c59a3e] via-[#e8c66d] to-[#c59a3e] opacity-50 cursor-not-allowed"
                        >
                            <Icon name="shieldcheck" size={19} />
                            Confirm Payment
                        </button>

                        {bill && currentAccount && accountBalance < totalAmount && (
                            <p className="text-xs text-red-400">
                                Insufficient balance in the selected account.
                            </p>
                        )}

                        <div className="flex items-center justify-center gap-2 text-[11px] text-gray-500">
                            <Icon name="lock" size={13} />
                            Secure payment authorization
                        </div>
                    </div>
                </Panel>
            </div>

            {/* Recent bill payments */}
            <Panel className="overflow-hidden">
                <div className="p-5 sm:p-6 pb-4 flex items-center justify-between gap-3">
                    <SectionTitle icon="clock">
                        Recent Bill Payments
                    </SectionTitle>
                    <button
                        type="button"
                        onClick={loadRecentPayments}
                        disabled={historyLoading}
                        className="text-xs sm:text-sm text-[#d8b45c] hover:text-[#f2d58e] whitespace-nowrap"
                    >
                        {historyLoading ? "Loading..." : "Refresh ↻"}
                    </button>
                </div>

                {recentPayments.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-180 text-sm text-left">
                            <thead className="bg-[#d8b45c]/5 text-gray-400 border-y border-[#594725]/50">
                                <tr>
                                    {["Date & Time", "Category", "Biller", "Amount", "Status", "Reference No."].map((heading) => (
                                        <th key={heading} className="px-5 py-4 font-medium">{heading}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {recentPayments.map((payment) => (
                                    <tr key={payment.id} className="border-b border-white/5 hover:bg-white/2">
                                        <td className="px-5 py-4 text-gray-300">{payment.created_at ? new Date(payment.created_at).toLocaleString("en-IN") : "—"}</td>
                                        <td className="px-5 py-4 text-gray-300 capitalize">{payment.category || "—"}</td>
                                        <td className="px-5 py-4 text-gray-300">{payment.biller_name || payment.biller_id || "—"}</td>
                                        <td className="px-5 py-4 text-[#e9c66f] font-semibold">₹{formatMoney(payment.amount)}</td>
                                        <td className="px-5 py-4">
                                            <span className="rounded-full px-3 py-1 text-xs bg-green-500/10 text-green-400 border border-green-500/20">
                                                {payment.status || "Completed"}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-gray-500">{payment.reference_id || "—"}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="border-t border-[#594725]/40 px-5 py-10 flex flex-col items-center text-center">
                        <div className="w-14 h-14 rounded-xl bg-[#d8b45c]/5 border border-[#594725]/50 flex items-center justify-center text-[#a98742] mb-3">
                            <Icon name="clock" size={25} />
                        </div>
                        <p className="text-white font-medium">No Recent Bill Payments</p>
                        <p className="text-gray-500 text-sm mt-1">
                            Your completed bill payments will appear here.
                        </p>
                    </div>
                )}
            </Panel>

            {/* Trust footer */}
            <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-xs text-gray-500 pb-2">
                <span className="flex items-center gap-2"><Icon name="shield" size={15} /> Secure Banking</span>
                <span className="flex items-center gap-2"><Icon name="lock" size={15} /> Protected Information</span>
                <span className="flex items-center gap-2"><Icon name="check" size={15} /> Transparent Charges</span>
            </div>
        </div>
    );
}

import { useEffect, useRef, useState } from "react";
import { apiUrl } from "../config/api";

const CARD_DESIGNS = {
    signature: { label: "Signature", image: "/cardImage/blackcard.png" },
    gold: { label: "Gold", image: "/cardImage/goldencard.png" },
    silver: { label: "Silver", image: "/cardImage/silvercard.png" },
};

const controlClass =
    "w-full rounded-lg border border-[#494133] bg-[#111] px-3 py-2.5 text-sm text-white outline-none focus:border-[#d8b45c]";

export default function CardManagement({ accounts = [] }) {
    const [cards, setCards] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [cardsLoadError, setCardsLoadError] = useState("");
    const [error, setError] = useState("");
    const [activeIndex, setActiveIndex] = useState(0);
    const [accountId, setAccountId] = useState("");
    const [cardType, setCardType] = useState("signature");
    const [showDetails, setShowDetails] = useState(false);
    const [showIssueForm, setShowIssueForm] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const controller = new AbortController();
        const loadCards = async () => {
            try {
                const response = await fetch(apiUrl("/api/cards"), {
                    credentials: "include",
                    signal: controller.signal,
                });
                const result = await response.json();
                if (!response.ok || result.success !== true || !Array.isArray(result.cards)) {
                    throw new Error(result.error || "Could not load your cards.");
                }
                setCards(result.cards);
                setCardsLoadError("");
                setError("");
            } catch (requestError) {
                if (!controller.signal.aborted) {
                    setCardsLoadError(requestError.message || "Could not load your cards.");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        loadCards();
        return () => controller.abort();
    }, []);

    const availableAccounts = accounts.filter(
        (account) =>
            (account.account_status || "").toLowerCase() === "active" &&
            !cards.some((card) => String(card.account_id) === String(account.id))
    );
    const activeCard = cards[activeIndex];

    const refreshCards = async () => {
        setLoading(true);
        try {
            const response = await fetch(apiUrl("/api/cards"), {
                credentials: "include",
            });
            const result = await response.json();
            if (!response.ok || result.success !== true || !Array.isArray(result.cards)) {
                throw new Error(result.error || "Could not load your cards.");
            }
            setCards(result.cards);
            setActiveIndex(0);
            setCardsLoadError("");
            setError("");
        } catch (requestError) {
            setCardsLoadError(requestError.message || "Could not load your cards.");
        } finally {
            setLoading(false);
        }
    };

    const createCard = async () => {
        const selectedAccount = availableAccounts.some(
            (account) => String(account.id) === String(accountId)
        )
            ? accountId
            : String(availableAccounts[0]?.id || "");
        if (!selectedAccount) {
            setError("Create an active bank account before issuing a card.");
            return;
        }

        setActionLoading(true);
        setError("");
        try {
            const response = await fetch(apiUrl("/api/cards"), {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    account_id: selectedAccount,
                    card_type: cardType,
                }),
            });
            const result = await response.json();
            if (!response.ok || result.success !== true || !result.card) {
                throw new Error(result.error || "Could not create a card.");
            }
            setCards((currentCards) => [...currentCards, result.card]);
            setActiveIndex(cards.length);
            requestAnimationFrame(() => {
                const container = containerRef.current;
                if (container) {
                    container.scrollTo({
                        left: container.scrollWidth,
                        behavior: "smooth",
                    });
                }
            });
            setShowDetails(false);
            setShowIssueForm(false);
            setAccountId("");
        } catch (requestError) {
            setError(requestError.message || "Could not create a card.");
        } finally {
            setActionLoading(false);
        }
    };

    const toggleFreeze = async () => {
        if (!activeCard) {
            return;
        }

        const status = activeCard.status === "frozen" ? "active" : "frozen";
        setActionLoading(true);
        setError("");
        try {
            const response = await fetch(
                apiUrl(`/api/cards/${activeCard.id}/status`),
                {
                    method: "PATCH",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ status }),
                }
            );
            const result = await response.json();
            if (!response.ok || result.success !== true || !result.card) {
                throw new Error(result.error || "Could not update card status.");
            }
            setCards((currentCards) =>
                currentCards.map((card) =>
                    card.id === result.card.id ? result.card : card
                )
            );
        } catch (requestError) {
            setError(requestError.message || "Could not update card status.");
        } finally {
            setActionLoading(false);
        }
    };

    const handleScroll = () => {
        const container = containerRef.current;
        if (!container || !container.clientWidth) {
            return;
        }
        setActiveIndex(
            Math.min(
                cards.length - 1,
                Math.round(container.scrollLeft / container.clientWidth)
            )
        );
    };

    const goToCard = (index) => {
        const container = containerRef.current;
        if (!container) {
            return;
        }
        container.scrollTo({
            left: container.clientWidth * index,
            behavior: "smooth",
        });
        setActiveIndex(index);
    };

    return (
        <section className="w-full rounded-xl border border-[#494133] p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-base font-semibold text-white">My Cards</h2>
                    <p className="mt-1 text-xs text-gray-500">
                        Your cards and controls, synced to your NBI account.
                    </p>
                </div>
                {cards.length > 0 && (
                    <span className="rounded-full border border-[#d8b45c]/25 bg-[#d8b45c]/10 px-3 py-1 text-[11px] text-[#d8b45c]">
                        {cards.length} {cards.length === 1 ? "card" : "cards"}
                    </span>
                )}
            </div>

            {loading ? (
                <div className="mt-5 flex h-48 items-center justify-center rounded-xl border border-white/5 bg-black/20 text-sm text-gray-400">
                    Loading your cards…
                </div>
            ) : cardsLoadError ? (
                <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/5 p-5 text-sm text-red-300">
                    <p role="alert">{cardsLoadError}</p>
                    <button
                        type="button"
                        onClick={refreshCards}
                        disabled={loading}
                        className="mt-2 text-[#d8b45c] underline disabled:opacity-50"
                    >
                        Retry
                    </button>
                </div>
            ) : cards.length > 0 ? (
                <>
                    <div
                        ref={containerRef}
                        onScroll={handleScroll}
                        className="mt-3 flex w-full snap-x snap-mandatory overflow-x-auto scroll-smooth scrollbar-none"
                    >
                        {cards.map((card, index) => {
                            const design = CARD_DESIGNS[card.card_type] || CARD_DESIGNS.signature;
                            const isLight = card.card_type === "gold" || card.card_type === "silver";
                            const textColor = isLight ? "#fcfcfc" : "#D8B45C";

                            return (
                                <div
                                    key={card.id}
                                    className="flex w-full shrink-0 snap-center justify-center px-2 py-4"
                                >
                                    <div className="relative w-full max-w-110">
                                        <img
                                            src={design.image}
                                            alt={`${design.label} NBI Card`}
                                            className={`block h-auto w-full object-contain drop-shadow-[0_15px_20px_rgba(0,0,0,0.6)] ${card.status === "frozen" ? "brightness-75" : ""}`}
                                        />
                                        <div
                                            className="absolute left-[11%] top-[51%]"
                                            style={{ color: textColor }}
                                        >
                                            <p className="whitespace-nowrap text-[clamp(11px,2.7vw,18px)] font-medium tracking-[0.12em]">
                                                •••• •••• •••• {card.last_four}
                                            </p>
                                            <p className="mt-[2%] whitespace-nowrap text-[clamp(8px,2vw,13px)] font-semibold uppercase tracking-[0.16em]">
                                                {card.holder_name}
                                            </p>
                                            <div className="mt-[2%] flex items-center gap-[clamp(12px,4vw,28px)] text-[clamp(7px,1.6vw,10px)]">
                                                <div>
                                                    <p className="text-[0.75em] font-semibold opacity-70">VALID THRU</p>
                                                    <p className="font-medium">{card.valid_thru}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[0.75em] font-semibold opacity-70">STATUS</p>
                                                    <p className="font-medium uppercase">{card.status}</p>
                                                </div>
                                            </div>
                                        </div>
                                        <span className="absolute right-[9%] top-[10%] rounded-full border border-black/10 bg-black/70 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider text-white">
                                            {card.status}
                                        </span>

                                        <span className="sr-only">
                                            Card {index + 1} of {cards.length}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-1 flex items-center justify-center gap-2">
                        {cards.map((card, index) => (
                            <button
                                key={card.id}
                                type="button"
                                onClick={() => goToCard(index)}
                                aria-label={`Show card ${index + 1}`}
                                aria-current={activeIndex === index ? "true" : undefined}
                                className={`rounded-full transition-all duration-300 ${activeIndex === index
                                    ? "h-2 w-5 bg-[#d8b45c]"
                                    : "h-2 w-2 bg-gray-600 hover:bg-gray-400"
                                    }`}
                            />
                        ))}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={toggleFreeze}
                            disabled={actionLoading}
                            className="rounded-lg border border-[#d8b45c] px-3 py-2.5 text-sm font-medium text-white transition hover:bg-[#d8b45c] hover:text-black disabled:opacity-50"
                        >
                            {actionLoading
                                ? "Updating…"
                                : activeCard?.status === "frozen"
                                    ? "Unfreeze Card"
                                    : "Freeze Card"}
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowDetails((show) => !show)}
                            className="rounded-lg border border-[#d8b45c] px-3 py-2.5 text-sm font-medium text-white transition hover:bg-[#d8b45c] hover:text-black"
                        >
                            {showDetails ? "Hide Details" : "Manage Card"}
                        </button>
                    </div>

                    {availableAccounts.length > 0 && (
                        <div className="mt-3">
                            <button
                                type="button"
                                onClick={() => setShowIssueForm((show) => !show)}
                                className="text-xs font-medium text-[#d8b45c] hover:text-[#e8c875]"
                            >
                                {showIssueForm ? "Cancel" : "+ Add another card"}
                            </button>
                        </div>
                    )}
                    {showIssueForm && availableAccounts.length > 0 && (
                        <div className="mt-3 grid gap-3 rounded-lg border border-white/10 bg-black/20 p-3 sm:grid-cols-[1fr_1fr_auto]">
                            <select
                                value={
                                    availableAccounts.some(
                                        (account) => String(account.id) === String(accountId)
                                    )
                                        ? accountId
                                        : String(availableAccounts[0].id)
                                }
                                onChange={(event) => setAccountId(event.target.value)}
                                aria-label="Account to link to new card"
                                className={controlClass}
                            >
                                {availableAccounts.map((account) => (
                                    <option key={account.id} value={account.id}>
                                        {account.account_type} ·•••• {String(account.account_number || "").slice(-4)}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={cardType}
                                onChange={(event) => setCardType(event.target.value)}
                                aria-label="New card design"
                                className={controlClass}
                            >
                                {Object.entries(CARD_DESIGNS).map(([value, design]) => (
                                    <option key={value} value={value}>{design.label}</option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={createCard}
                                disabled={actionLoading}
                                className="rounded-lg bg-[#d8b45c] px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-[#e8c875] disabled:opacity-50"
                            >
                                {actionLoading ? "Creating…" : "Create card"}
                            </button>
                        </div>
                    )}

                    {showDetails && activeCard && (
                        <div className="mt-3 grid gap-2 rounded-lg border border-white/10 bg-black/20 p-4 text-xs sm:grid-cols-2">
                            <p className="text-gray-400">
                                Design <span className="float-right text-white">{CARD_DESIGNS[activeCard.card_type]?.label || "Signature"}</span>
                            </p>
                            <p className="text-gray-400">
                                Linked account <span className="float-right text-white">•••• {activeCard.account_last_four || "----"}</span>
                            </p>
                            <p className="text-gray-400">
                                Card number <span className="float-right text-white">•••• {activeCard.last_four}</span>
                            </p>
                            <p className="text-gray-400">
                                Valid thru <span className="float-right text-white">{activeCard.valid_thru}</span>
                            </p>
                            <p className="text-gray-400 sm:col-span-2">
                                This stores only the last four digits. No PAN or CVV is issued or stored.
                            </p>
                        </div>
                    )}
                </>
            ) : (
                <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-5">
                    <p className="font-medium text-white">No cards yet</p>
                    <p className="mt-1 text-xs leading-5 text-gray-400">
                        Create a card linked to one of your active accounts.
                    </p>
                    {availableAccounts.length > 0 ? (
                        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                            <select
                                value={accountId || String(availableAccounts[0].id)}
                                onChange={(event) => setAccountId(event.target.value)}
                                aria-label="Account to link to card"
                                className={controlClass}
                            >
                                {availableAccounts.map((account) => (
                                    <option key={account.id} value={account.id}>
                                        {account.account_type} ·•••• {String(account.account_number || "").slice(-4)}
                                    </option>
                                ))}
                            </select>
                            <select
                                value={cardType}
                                onChange={(event) => setCardType(event.target.value)}
                                aria-label="card design"
                                className={controlClass}
                            >
                                {Object.entries(CARD_DESIGNS).map(([value, design]) => (
                                    <option key={value} value={value}>{design.label}</option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={createCard}
                                disabled={actionLoading}
                                className="rounded-lg bg-[#d8b45c] px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-[#e8c875] disabled:opacity-50"
                            >
                                {actionLoading ? "Creating…" : "Create Card"}
                            </button>
                        </div>
                    ) : (
                        <p className="mt-3 text-xs text-gray-500">
                            No eligible active accounts are available for a new card.
                        </p>
                    )}
                </div>
            )}

            {error && (
                <div
                    role="alert"
                    className="mt-3 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs text-red-300"
                >
                    {error}
                </div>
            )}
        </section>
    );
}

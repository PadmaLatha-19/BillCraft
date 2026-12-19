const VALID_FREQUENCIES = [
    "weekly",
    "monthly",
    "quarterly",
    "half-yearly",
    "yearly"
];

const FREQUENCY_MONTHS = {
    monthly: 1,
    quarterly: 3,
    "half-yearly": 6,
    yearly: 12
};

const normalizeToUtcDate = (dateInput) => {
    if (!dateInput) return null;

    if (typeof dateInput === "string") {
        const trimmed = dateInput.trim();
        const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
        if (isoDateMatch) {
            const year = Number(isoDateMatch[1]);
            const monthIndex = Number(isoDateMatch[2]) - 1;
            const day = Number(isoDateMatch[3]);
            const utc = new Date(Date.UTC(year, monthIndex, day));
            if (
                utc.getUTCFullYear() === year &&
                utc.getUTCMonth() === monthIndex &&
                utc.getUTCDate() === day
            ) {
                return utc;
            }
            return null;
        }
    }

    const parsed = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(parsed.getTime())) return null;

    return new Date(
        Date.UTC(
            parsed.getUTCFullYear(),
            parsed.getUTCMonth(),
            parsed.getUTCDate()
        )
    );
};

const getLocalTodayUtc = (referenceDate = new Date()) =>
    new Date(
        Date.UTC(
            referenceDate.getFullYear(),
            referenceDate.getMonth(),
            referenceDate.getDate()
        )
    );

const getDaysInMonthUTC = (year, monthIndex) =>
    new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

const addMonthsClampedUTC = (baseUtcDate, monthsToAdd, anchorDay) => {
    const baseYear = baseUtcDate.getUTCFullYear();
    const baseMonth = baseUtcDate.getUTCMonth();

    const totalMonths = baseYear * 12 + baseMonth + monthsToAdd;
    const targetYear = Math.floor(totalMonths / 12);
    const targetMonth = ((totalMonths % 12) + 12) % 12;

    const maxDay = getDaysInMonthUTC(targetYear, targetMonth);
    const targetDay = Math.min(anchorDay, maxDay);

    return new Date(Date.UTC(targetYear, targetMonth, targetDay));
};

/**
 * Calculates the next invoice date from a base date (typically the schedule startDate)
 * using pure calendar arithmetic so month-end dates like Jan 31 map to Feb 28/29 and Mar 31.
 */
const calculateNextInvoiceDate = (
    baseDateInput,
    frequency,
    occurrenceCount = 1,
    anchorDayOverride = null
) => {
    if (!VALID_FREQUENCIES.includes(frequency)) {
        throw new Error(`Invalid recurring frequency: ${frequency}`);
    }

    const baseUtc = normalizeToUtcDate(baseDateInput);
    if (!baseUtc) {
        throw new Error("Invalid base date for schedule calculation");
    }

    const steps = Math.max(0, Number(occurrenceCount) || 0);
    if (steps === 0) {
        return baseUtc;
    }

    if (frequency === "weekly") {
        return new Date(
            Date.UTC(
                baseUtc.getUTCFullYear(),
                baseUtc.getUTCMonth(),
                baseUtc.getUTCDate() + 7 * steps
            )
        );
    }

    const monthsPerStep = FREQUENCY_MONTHS[frequency];
    const anchorDay = anchorDayOverride || baseUtc.getUTCDate();

    return addMonthsClampedUTC(baseUtc, monthsPerStep * steps, anchorDay);
};

const getInitialNextInvoiceDate = (startDateInput, frequency) => {
    if (!VALID_FREQUENCIES.includes(frequency)) {
        throw new Error(`Invalid recurring frequency: ${frequency}`);
    }

    const startUtc = normalizeToUtcDate(startDateInput);
    if (!startUtc) {
        throw new Error("Invalid start date");
    }

    return startUtc;
};

const isDateDue = (scheduledDateInput, referenceDate = new Date()) => {
    const scheduledUtc = normalizeToUtcDate(scheduledDateInput);
    if (!scheduledUtc) return false;

    const todayUtc = getLocalTodayUtc(referenceDate);
    return scheduledUtc.getTime() <= todayUtc.getTime();
};

const hasDatePassedEndDate = (targetDateInput, endDateInput) => {
    if (!endDateInput) return false;
    const targetUtc = normalizeToUtcDate(targetDateInput);
    const endUtc = normalizeToUtcDate(endDateInput);
    if (!targetUtc || !endUtc) return false;
    return targetUtc.getTime() > endUtc.getTime();
};

const deriveDueDateFromTerms = (invoiceDateUtc, paymentTerms = "") => {
    const normalized = String(paymentTerms).trim().toLowerCase();
    let offsetDays = 15;

    if (normalized.includes("receipt")) {
        offsetDays = 0;
    } else {
        const netMatch = /(\d+)\s*day|net\s*(\d+)/i.exec(normalized);
        if (netMatch) {
            offsetDays = Number(netMatch[1] || netMatch[2]) || 15;
        }
    }

    return new Date(
        Date.UTC(
            invoiceDateUtc.getUTCFullYear(),
            invoiceDateUtc.getUTCMonth(),
            invoiceDateUtc.getUTCDate() + offsetDays
        )
    );
};

module.exports = {
    VALID_FREQUENCIES,
    normalizeToUtcDate,
    getLocalTodayUtc,
    calculateNextInvoiceDate,
    getInitialNextInvoiceDate,
    isDateDue,
    hasDatePassedEndDate,
    deriveDueDateFromTerms
};

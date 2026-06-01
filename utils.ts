
/**
 * Formats a date string into a user-friendly format (e.g., "26 Nov, 2025").
 * Handles both YYYY-MM-DD strings and ISO timestamps.
 */
export const formatDate = (dateStr: string): string => {
  if (!dateStr) return '-';

  try {
    // Handle YYYY-MM-DD strings explicitly to avoid timezone shifts
    // (new Date('2025-01-01') is UTC, which might show as Dec 31 in local time)
    if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [year, month, day] = dateStr.split('-').map(Number);
      const date = new Date(year, month - 1, day);
      return new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(date);
    }

    // Handle standard Date objects or ISO strings
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;

    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(date);
  } catch (e) {
    return dateStr;
  }
};

/**
 * Formats an ISO string to a short time format (e.g., "14:30").
 */
export const formatTime = (isoString: string): string => {
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '';
  }
};

/**
 * Derives the Block Name from a Room Number string.
 * Logic: Finds the first digit. e.g., "Room 7034" -> "7" -> "Block No.7"
 */
export const getBlockFromRoom = (room: string | number | undefined): string | null => {
  if (!room) return null;
  const str = room.toString().trim();
  const match = str.match(/\d/); // Find the first digit
  if (match) {
    return `Block No.${match[0]}`;
  }
  return null;
};

/**
 * Structured Logger for CampusTrade
 * Formats events and errors consistently for production observability.
 */
export const logEvent = (level, message, metadata = {}) => {
  const logEntry = {
    timestamp: new Date().toISOString(),
    level: level.toUpperCase(),
    message,
    ...(metadata.adminId && { adminId: Number(metadata.adminId) }),
    ...(metadata.action && { action: metadata.action }),
    ...(metadata.targetId && { targetId: metadata.targetId }),
    ...(metadata.requestId && { requestId: metadata.requestId }),
    ...(metadata.errorCode && { errorCode: metadata.errorCode }),
    ...(metadata.details && { details: metadata.details }),
  };

  const formattedLog = JSON.stringify(logEntry);

  if (level === 'error' || level === 'critical') {
    console.error(formattedLog);
  } else if (level === 'warn') {
    console.warn(formattedLog);
  } else {
    console.log(formattedLog);
  }
};

export default logEvent;

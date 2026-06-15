/**
 * request-logger.js — Express middleware for per-request logging
 */

import { randomUUID } from 'crypto';
import { logger, runWithRequestContext } from '../logger.js';

const SILENT_PATHS = new Set(['/health', '/favicon.ico', '/robots.txt']);

export function requestLogger(req, res, next) {
  const requestId = randomUUID();
  const startTime = process.hrtime.bigint();
  const fullPath = req.originalUrl;

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  runWithRequestContext(requestId, undefined, () => {
    const isSilent = SILENT_PATHS.has(fullPath);

    if (!isSilent) {
      logger.debug('request_start', {
        method: req.method,
        url:    fullPath,
        ip:     req.ip ?? req.socket?.remoteAddress,
      });
    }

    res.on('finish', () => {
      if (isSilent) return;
      const durationMs = Number(process.hrtime.bigint() - startTime) / 1_000_000;
      const status     = res.statusCode;
      const level      = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';
      logger[level]('request_end', {
        method:      req.method,
        url:         fullPath,
        status,
        duration_ms: Math.round(durationMs),
        user_id:     req.user?.id ?? undefined,
      });
    });

    next();
  });
}

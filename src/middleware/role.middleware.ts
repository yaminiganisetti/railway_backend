import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/apiResponse";
import { UserRole } from "../models/User.model";

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    if (!roles.includes(req.user.role as UserRole)) {
      return next(new AppError("Forbidden", 403));
    }
    next();
  };
}

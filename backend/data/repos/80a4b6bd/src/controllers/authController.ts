import { Request, Response } from 'express';
import { UserService } from '../services/userService';

const userService = new UserService();

export class AuthController {
  public static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await userService.authenticate(email, password);
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(401).json({ success: false, error: error.message });
    }
  }

  public static async register(req: Request, res: Response): Promise<void> {
    try {
      const newUser = await userService.register(req.body);
      res.status(201).json({ success: true, user: newUser });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }
}

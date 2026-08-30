import { exec } from 'child_process';
import util from 'util';
import path from 'path';
import fs from 'fs';
import AdmZip from 'adm-zip';
import axios from 'axios';
import { config } from '../config/index.js';

const execPromise = util.promisify(exec);

export class GitService {
  public static async cloneRepo(repoUrl: string, projectId: string): Promise<string> {
    const targetDir = path.join(config.reposDir, projectId);
    if (fs.existsSync(targetDir)) {
      fs.rmSync(targetDir, { recursive: true, force: true });
    }
    fs.mkdirSync(targetDir, { recursive: true });

    try {
      console.log(`Cloning ${repoUrl} into ${targetDir}...`);
      await execPromise(`git clone --depth 1 "${repoUrl}" "${targetDir}"`);
      return targetDir;
    } catch (gitErr: any) {
      console.warn(`Git clone failed (${gitErr.message}), attempting direct GitHub ZIP download...`);
      return await GitService.downloadGitHubZip(repoUrl, targetDir);
    }
  }

  public static async downloadGitHubZip(repoUrl: string, targetDir: string): Promise<string> {
    // e.g. https://github.com/facebook/react -> https://github.com/facebook/react/archive/refs/heads/main.zip
    const cleanUrl = repoUrl.replace(/\.git$/, '').replace(/\/$/, '');
    const zipUrlMain = `${cleanUrl}/archive/refs/heads/main.zip`;
    const zipUrlMaster = `${cleanUrl}/archive/refs/heads/master.zip`;

    let buffer: Buffer | null = null;
    try {
      const resp = await axios.get(zipUrlMain, { responseType: 'arraybuffer' });
      buffer = Buffer.from(resp.data);
    } catch {
      const resp = await axios.get(zipUrlMaster, { responseType: 'arraybuffer' });
      buffer = Buffer.from(resp.data);
    }

    if (!buffer) {
      throw new Error(`Unable to fetch repository from ${repoUrl}`);
    }

    const zip = new AdmZip(buffer);
    zip.extractAllTo(targetDir, true);

    // If unzipped into a subfolder, hoist contents
    const entries = fs.readdirSync(targetDir);
    if (entries.length === 1 && fs.statSync(path.join(targetDir, entries[0])).isDirectory()) {
      const subDir = path.join(targetDir, entries[0]);
      const subFiles = fs.readdirSync(subDir);
      for (const f of subFiles) {
        fs.renameSync(path.join(subDir, f), path.join(targetDir, f));
      }
      fs.rmdirSync(subDir);
    }

    return targetDir;
  }

  public static extractZip(zipFilePath: string, projectId: string): string {
    const targetDir = path.join(config.reposDir, projectId);
    if (fs.existsSync(targetDir)) {
      fs.rmSync(targetDir, { recursive: true, force: true });
    }
    fs.mkdirSync(targetDir, { recursive: true });

    const zip = new AdmZip(zipFilePath);
    zip.extractAllTo(targetDir, true);
    return targetDir;
  }

  public static createSampleProject(projectId: string): string {
    const targetDir = path.join(config.reposDir, projectId);
    fs.mkdirSync(path.join(targetDir, 'src', 'auth'), { recursive: true });
    fs.mkdirSync(path.join(targetDir, 'src', 'controllers'), { recursive: true });
    fs.mkdirSync(path.join(targetDir, 'src', 'services'), { recursive: true });
    fs.mkdirSync(path.join(targetDir, 'src', 'models'), { recursive: true });

    // Sample files
    fs.writeFileSync(
      path.join(targetDir, 'src', 'auth', 'jwt.ts'),
      `import jwt from 'jsonwebtoken';

export interface TokenPayload {
  userId: string;
  role: 'admin' | 'user' | 'developer';
}

export class JWTService {
  private secret: string;

  constructor(secret: string = process.env.JWT_SECRET || 'super-secret-key') {
    this.secret = secret;
  }

  public generateToken(payload: TokenPayload, expiresIn: string = '24h'): string {
    return jwt.sign(payload, this.secret, { expiresIn });
  }

  public verifyToken(token: string): TokenPayload {
    try {
      return jwt.verify(token, this.secret) as TokenPayload;
    } catch (err) {
      throw new Error('Invalid or expired authentication token');
    }
  }
}
`
    );

    fs.writeFileSync(
      path.join(targetDir, 'src', 'services', 'userService.ts'),
      `import { JWTService, TokenPayload } from '../auth/jwt';
import { User, UserModel } from '../models/User';

export class UserService {
  private jwtService: JWTService;

  constructor() {
    this.jwtService = new JWTService();
  }

  public async authenticate(email: string, passwordHash: string): Promise<{ token: string; user: User }> {
    const user = await UserModel.findByEmail(email);
    if (!user || user.passwordHash !== passwordHash) {
      throw new Error('Invalid email or password credentials');
    }

    const payload: TokenPayload = {
      userId: user.id,
      role: user.role
    };

    const token = this.jwtService.generateToken(payload);
    return { token, user };
  }

  public async register(userData: Omit<User, 'id'>): Promise<User> {
    return await UserModel.create(userData);
  }
}
`
    );

    fs.writeFileSync(
      path.join(targetDir, 'src', 'models', 'User.ts'),
      `export interface User {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'user' | 'developer';
  createdAt: Date;
}

export class UserModel {
  private static users: Map<string, User> = new Map();

  public static async findByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((u) => u.email === email);
  }

  public static async create(data: Omit<User, 'id'>): Promise<User> {
    const user: User = {
      ...data,
      id: 'usr_' + Math.random().toString(36).substring(2, 9),
      createdAt: new Date()
    };
    this.users.set(user.id, user);
    return user;
  }
}
`
    );

    fs.writeFileSync(
      path.join(targetDir, 'src', 'controllers', 'authController.ts'),
      `import { Request, Response } from 'express';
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
`
    );

    fs.writeFileSync(
      path.join(targetDir, 'README.md'),
      `# E-Commerce Auth Microservice

An authentication and identity microservice built with Node.js, Express, and TypeScript.

## Modules:
- **Auth**: JWT token creation, signature verification, and RBAC claims.
- **Services**: User authentication business logic.
- **Models**: In-memory and Mongo User schema definitions.
- **Controllers**: Express REST endpoints for user authentication.
`
    );

    return targetDir;
  }
}

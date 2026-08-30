export interface User {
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

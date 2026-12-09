import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { JwtPayload } from './auth.types';
import { verifyPassword } from './password';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(account: unknown, password: unknown): Promise<{ token: string }> {
    if (typeof account !== 'string' || !account.trim() || account.length > 100 ||
        typeof password !== 'string' || !password || password.length > 256) {
      throw new UnauthorizedException('账号或密码错误');
    }
    const credential = await this.prisma.userCredential.findUnique({
      where: { account: account.trim() },
      include: { user: true },
    });
    const validPassword = await verifyPassword(password, credential?.passwordHash);
    if (!credential || !validPassword) {
      throw new UnauthorizedException('账号或密码错误');
    }
    const { id, nickname } = credential.user;
    const payload: JwtPayload = { sub: id, nickname };
    return { token: await this.jwtService.signAsync(payload) };
  }

  async getMe(userId: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('用户不存在');
    return user;
  }
}

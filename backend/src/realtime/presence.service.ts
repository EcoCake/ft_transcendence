import { Injectable } from '@nestjs/common';

//keeps track of who is online, in memory. one user can have several sockets open
//(2 tabs, phone + laptop) so we count sockets per user instead of a simple true/false,
//closing one tab shouldnt make you look offline while the other tab is still open
@Injectable()
export class PresenceService {
  private socketCounts = new Map<string, number>(); //userId -> how many sockets that user has open

  //returns true if this was the users FIRST socket aka they just came online
  addSocket(userId: string): boolean {
    const count = this.socketCounts.get(userId) ?? 0;
    this.socketCounts.set(userId, count + 1);
    return count === 0;
  }

  //returns true if this was the users LAST socket aka they just went offline
  removeSocket(userId: string): boolean {
    const count = this.socketCounts.get(userId) ?? 0;
    if (count <= 1) {
      this.socketCounts.delete(userId);
      return count === 1;
    }
    this.socketCounts.set(userId, count - 1);
    return false;
  }

  isOnline(userId: string): boolean {
    return this.socketCounts.has(userId);
  }

  onlineUserIds(): string[] {
    return [...this.socketCounts.keys()];
  }
}

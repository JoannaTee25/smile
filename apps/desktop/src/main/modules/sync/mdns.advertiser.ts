import { Bonjour, type Service } from 'bonjour-service';

export class MdnsAdvertiser {
  private bonjour: Bonjour | null = null;
  private service: Service | null = null;
  private active = false;
  private serviceName = '';

  isActive(): boolean {
    return this.active;
  }

  getServiceName(): string {
    return this.serviceName;
  }

  start(port: number, hostName: string): boolean {
    this.stop();
    try {
      const bonjour = new Bonjour({}, () => {
        this.active = false;
      });
      this.serviceName = `Smile (${hostName})`;
      const service = bonjour.publish({
        name: this.serviceName,
        type: 'smile-sync',
        protocol: 'tcp',
        port,
        txt: {
          app: 'smile',
          version: '0.3.0',
          host: hostName,
        },
      });
      service.on('error', () => {
        this.active = false;
      });
      this.bonjour = bonjour;
      this.service = service;
      this.active = true;
      return true;
    } catch {
      this.active = false;
      return false;
    }
  }

  stop(): void {
    try {
      this.service?.stop?.();
    } catch {
      // ignore shutdown error
    }
    try {
      this.bonjour?.unpublishAll?.();
      this.bonjour?.destroy?.();
    } catch {
      // ignore shutdown error
    }
    this.service = null;
    this.bonjour = null;
    this.active = false;
  }
}

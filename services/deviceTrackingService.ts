interface DeviceSnapshot {
  width: number;
  height: number;
  isMobile: boolean;
  visible: boolean;
}

class DeviceTracker {
  private running = false;
  private snapshot: DeviceSnapshot = { width: 0, height: 0, isMobile: false, visible: true };

  private update = () => {
    this.snapshot = {
      width: window.innerWidth,
      height: window.innerHeight,
      isMobile: window.matchMedia('(max-width: 767px)').matches,
      visible: document.visibilityState === 'visible',
    };
    window.dispatchEvent(new CustomEvent<DeviceSnapshot>('mymickey:device-state', { detail: this.snapshot }));
  };

  start(): void {
    if (this.running || typeof window === 'undefined') return;
    this.running = true;
    window.addEventListener('resize', this.update);
    document.addEventListener('visibilitychange', this.update);
    this.update();
  }

  stop(): void {
    if (!this.running || typeof window === 'undefined') return;
    this.running = false;
    window.removeEventListener('resize', this.update);
    document.removeEventListener('visibilitychange', this.update);
  }

  getSnapshot(): DeviceSnapshot {
    return this.snapshot;
  }
}

export const deviceTracker = new DeviceTracker();

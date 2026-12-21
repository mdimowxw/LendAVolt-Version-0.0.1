export interface HardwareBatteryInfo {
  levelPct: number;
  isCharging: boolean;
  pluggedType: 'AC' | 'USB' | 'Wireless' | 'Unplugged';
  temperatureC?: number;
  voltageMv?: number;
  health?: string;
  technology?: string;
  currentNowUa?: number;
  chargeCounterMah?: number;
  designCapacityMah?: number;
  cycleCount?: number;
  manufacturer?: string;
  model?: string;
}

export interface UsbSafetyStatus {
  pluggedType: 'AC' | 'USB' | 'Wireless' | 'Unplugged';
  usbConnected: boolean;
  usbConfigured: boolean;
  hostConnected: boolean;
  adbEnabled: boolean;
  dataTransferModes: string[];
  usbAccessoryCount: number;
  attachedDevices: string[];
  riskLevel: 'safe' | 'caution' | 'warning';
  checkedAtMs?: number;
}

interface CapacitorPluginListenerHandle {
  remove: () => Promise<void>;
}

interface HardwareBatteryPluginBridge {
  getBatteryInfo: () => Promise<HardwareBatteryInfo>;
  getUsbSafetyStatus?: () => Promise<UsbSafetyStatus>;
  addListener?: {
    (
      eventName: 'batteryChange',
      listenerFunc: (data: HardwareBatteryInfo) => void,
    ): Promise<CapacitorPluginListenerHandle>;
    (
      eventName: 'usbSafetyChange',
      listenerFunc: (data: UsbSafetyStatus) => void,
    ): Promise<CapacitorPluginListenerHandle>;
  };
}

interface CapacitorWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      HardwareBattery?: HardwareBatteryPluginBridge;
    };
  };
}

function getBridge(): HardwareBatteryPluginBridge | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as CapacitorWindow).Capacitor;
  const plugin = cap?.Plugins?.HardwareBattery;
  if (!plugin || typeof plugin.getBatteryInfo !== 'function') {
    return null;
  }
  return plugin;
}

export function isNativeHardwareBatteryAvailable(): boolean {
  return getBridge() !== null;
}

export async function getNativeHardwareBattery(): Promise<HardwareBatteryInfo | null> {
  const bridge = getBridge();
  if (!bridge) return null;
  try {
    return await bridge.getBatteryInfo();
  } catch {
    return null;
  }
}

export async function getNativeUsbSafety(): Promise<UsbSafetyStatus | null> {
  const bridge = getBridge();
  if (!bridge || typeof bridge.getUsbSafetyStatus !== 'function') return null;
  try {
    return await bridge.getUsbSafetyStatus();
  } catch {
    return null;
  }
}

export function subscribeNativeHardwareBattery(
  onUpdate: (info: HardwareBatteryInfo) => void,
): () => void {
  const bridge = getBridge();
  if (!bridge) return () => {};

  let disposed = false;
  let listenerHandle: CapacitorPluginListenerHandle | null = null;

  void bridge
    .getBatteryInfo()
    .then((info) => {
      if (!disposed) onUpdate(info);
    })
    .catch(() => {
      // Native plugin unavailable or rejected
    });

  if (typeof bridge.addListener === 'function') {
    void bridge
      .addListener('batteryChange', (info) => {
        if (!disposed) onUpdate(info);
      })
      .then((handle) => {
        if (disposed) {
          void handle.remove();
        } else {
          listenerHandle = handle;
        }
      })
      .catch(() => {
        // Event listener unsupported on this Capacitor runtime
      });
  }

  return () => {
    disposed = true;
    if (listenerHandle) {
      void listenerHandle.remove();
    }
  };
}

export function subscribeNativeUsbSafety(
  onUpdate: (status: UsbSafetyStatus) => void,
): () => void {
  const bridge = getBridge();
  if (!bridge || typeof bridge.getUsbSafetyStatus !== 'function') return () => {};

  let disposed = false;
  let listenerHandle: CapacitorPluginListenerHandle | null = null;

  void bridge
    .getUsbSafetyStatus()
    .then((status) => {
      if (!disposed) onUpdate(status);
    })
    .catch(() => {
      // USB safety check unsupported
    });

  if (typeof bridge.addListener === 'function') {
    void bridge
      .addListener('usbSafetyChange', (status) => {
        if (!disposed) onUpdate(status);
      })
      .then((handle) => {
        if (disposed) {
          void handle.remove();
        } else {
          listenerHandle = handle;
        }
      })
      .catch(() => {
        // Event listener unsupported on this Capacitor runtime
      });
  }

  return () => {
    disposed = true;
    if (listenerHandle) {
      void listenerHandle.remove();
    }
  };
}

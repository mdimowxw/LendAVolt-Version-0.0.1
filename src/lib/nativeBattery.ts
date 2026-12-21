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
    ): CapacitorPluginListenerHandle | Promise<CapacitorPluginListenerHandle>;
    (
      eventName: 'usbSafetyChange',
      listenerFunc: (data: UsbSafetyStatus) => void,
    ): CapacitorPluginListenerHandle | Promise<CapacitorPluginListenerHandle>;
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

function removeHandleSafely(handle: CapacitorPluginListenerHandle | null): void {
  if (!handle || typeof handle.remove !== 'function') return;
  try {
    void Promise.resolve(handle.remove()).catch(() => {
      // Listener already removed
    });
  } catch {
    // Ignore synchronous remove errors
  }
}

function attachListenerSafely<T extends 'batteryChange' | 'usbSafetyChange'>(
  bridge: HardwareBatteryPluginBridge,
  eventName: T,
  onEvent: T extends 'batteryChange'
    ? (data: HardwareBatteryInfo) => void
    : (data: UsbSafetyStatus) => void,
  isDisposed: () => boolean,
  onHandle: (handle: CapacitorPluginListenerHandle) => void,
): void {
  if (typeof bridge.addListener !== 'function') return;
  try {
    const result =
      eventName === 'batteryChange'
        ? bridge.addListener(
            'batteryChange',
            onEvent as (data: HardwareBatteryInfo) => void,
          )
        : bridge.addListener(
            'usbSafetyChange',
            onEvent as (data: UsbSafetyStatus) => void,
          );

    // Capacitor Android returns the listener handle synchronously on direct Plugins access,
    // whereas newer JS proxies return a Promise. Promise.resolve handles both safely.
    void Promise.resolve(result)
      .then((handle) => {
        if (!handle || typeof handle.remove !== 'function') return;
        if (isDisposed()) {
          removeHandleSafely(handle);
        } else {
          onHandle(handle);
        }
      })
      .catch(() => {
        // Event listener unsupported on this Capacitor runtime
      });
  } catch {
    // Ignore unsupported addListener implementations
  }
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

  void Promise.resolve(bridge.getBatteryInfo())
    .then((info) => {
      if (!disposed) onUpdate(info);
    })
    .catch(() => {
      // Native plugin unavailable or rejected
    });

  attachListenerSafely(
    bridge,
    'batteryChange',
    (info) => {
      if (!disposed) onUpdate(info);
    },
    () => disposed,
    (handle) => {
      listenerHandle = handle;
    },
  );

  return () => {
    disposed = true;
    removeHandleSafely(listenerHandle);
    listenerHandle = null;
  };
}

export function subscribeNativeUsbSafety(
  onUpdate: (status: UsbSafetyStatus) => void,
): () => void {
  const bridge = getBridge();
  if (!bridge || typeof bridge.getUsbSafetyStatus !== 'function') return () => {};

  let disposed = false;
  let listenerHandle: CapacitorPluginListenerHandle | null = null;

  void Promise.resolve(bridge.getUsbSafetyStatus())
    .then((status) => {
      if (!disposed) onUpdate(status);
    })
    .catch(() => {
      // USB safety check unsupported
    });

  attachListenerSafely(
    bridge,
    'usbSafetyChange',
    (status) => {
      if (!disposed) onUpdate(status);
    },
    () => disposed,
    (handle) => {
      listenerHandle = handle;
    },
  );

  return () => {
    disposed = true;
    removeHandleSafely(listenerHandle);
    listenerHandle = null;
  };
}

package com.lendavolt.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.hardware.usb.UsbConstants;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbInterface;
import android.hardware.usb.UsbManager;
import android.os.BatteryManager;
import android.os.Build;
import android.provider.Settings;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.lang.reflect.Constructor;
import java.lang.reflect.Method;
import java.util.HashMap;

/**
 * Native Capacitor plugin for Android hardware battery telemetry AND real-time
 * USB data-exposure safety monitoring (MTP, PTP, ADB, RNDIS, HID/storage accessories).
 *
 * Note: Android cannot scan another phone/cable's firmware for hidden malware.
 * This plugin surfaces real OS-level USB data flags and USB Debugging state so
 * users know immediately when a charging connection can also transfer data.
 *
 * Setup:
 * 1. Copy this file to:
 *    android/app/src/main/java/com/lendavolt/app/HardwareBatteryPlugin.java
 * 2. In MainActivity.java, add inside onCreate (before super.onCreate):
 *    registerPlugin(HardwareBatteryPlugin.class);
 */
@CapacitorPlugin(name = "HardwareBattery")
public class HardwareBatteryPlugin extends Plugin {

    private static final String ACTION_USB_STATE = "android.hardware.usb.action.USB_STATE";

    private BroadcastReceiver batteryReceiver;
    private BroadcastReceiver usbReceiver;
    private Integer cachedDesignCapacityMah = null;

    @Override
    public void load() {
        cachedDesignCapacityMah = readDesignCapacityMah();

        batteryReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent != null) {
                    notifyListeners("batteryChange", buildBatteryPayload(intent));
                    notifyListeners("usbSafetyChange", buildUsbSafetyPayload(intent, readStickyUsbIntent()));
                }
            }
        };
        IntentFilter batteryFilter = new IntentFilter(Intent.ACTION_BATTERY_CHANGED);
        registerCompat(batteryReceiver, batteryFilter);

        usbReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent != null) {
                    notifyListeners("usbSafetyChange", buildUsbSafetyPayload(readStickyBatteryIntent(), intent));
                }
            }
        };
        IntentFilter usbFilter = new IntentFilter(ACTION_USB_STATE);
        registerCompat(usbReceiver, usbFilter);
    }

    @Override
    protected void handleOnDestroy() {
        unregisterQuietly(batteryReceiver);
        batteryReceiver = null;
        unregisterQuietly(usbReceiver);
        usbReceiver = null;
        super.handleOnDestroy();
    }

    @PluginMethod
    public void getBatteryInfo(PluginCall call) {
        Intent intent = readStickyBatteryIntent();
        if (intent == null) {
            call.reject("Unable to read Android battery status");
            return;
        }
        call.resolve(buildBatteryPayload(intent));
    }

    @PluginMethod
    public void getUsbSafetyStatus(PluginCall call) {
        call.resolve(buildUsbSafetyPayload(readStickyBatteryIntent(), readStickyUsbIntent()));
    }

    private void registerCompat(BroadcastReceiver receiver, IntentFilter filter) {
        try {
            if (Build.VERSION.SDK_INT >= 33) {
                getContext().registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED);
            } else {
                getContext().registerReceiver(receiver, filter);
            }
        } catch (Exception ignored) {
            // Avoid crashing on strict OEM broadcast restrictions
        }
    }

    private void unregisterQuietly(BroadcastReceiver receiver) {
        if (receiver == null) return;
        try {
            getContext().unregisterReceiver(receiver);
        } catch (Exception ignored) {
            // Receiver already unregistered
        }
    }

    private Intent readStickyBatteryIntent() {
        try {
            IntentFilter filter = new IntentFilter(Intent.ACTION_BATTERY_CHANGED);
            return Build.VERSION.SDK_INT >= 33
                    ? getContext().registerReceiver(null, filter, Context.RECEIVER_NOT_EXPORTED)
                    : getContext().registerReceiver(null, filter);
        } catch (Exception ignored) {
            return null;
        }
    }

    private Intent readStickyUsbIntent() {
        try {
            IntentFilter filter = new IntentFilter(ACTION_USB_STATE);
            return Build.VERSION.SDK_INT >= 33
                    ? getContext().registerReceiver(null, filter, Context.RECEIVER_NOT_EXPORTED)
                    : getContext().registerReceiver(null, filter);
        } catch (Exception ignored) {
            return null;
        }
    }

    private String getPluggedType(Intent batteryIntent) {
        if (batteryIntent == null) return "Unplugged";
        int plugged = batteryIntent.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0);
        if (plugged == BatteryManager.BATTERY_PLUGGED_AC) return "AC";
        if (plugged == BatteryManager.BATTERY_PLUGGED_USB) return "USB";
        if (plugged == BatteryManager.BATTERY_PLUGGED_WIRELESS) return "Wireless";
        return "Unplugged";
    }

    private JSObject buildUsbSafetyPayload(Intent batteryIntent, Intent usbIntent) {
        JSObject data = new JSObject();
        String pluggedType = getPluggedType(batteryIntent);
        data.put("pluggedType", pluggedType);

        boolean usbConnected = usbIntent != null && usbIntent.getBooleanExtra("connected", false);
        boolean usbConfigured = usbIntent != null && usbIntent.getBooleanExtra("configured", false);
        boolean hostConnected = usbIntent != null && usbIntent.getBooleanExtra("host_connected", false);
        data.put("usbConnected", usbConnected);
        data.put("usbConfigured", usbConfigured);
        data.put("hostConnected", hostConnected);

        boolean adbEnabled = false;
        try {
            adbEnabled = Settings.Global.getInt(
                    getContext().getContentResolver(),
                    Settings.Global.ADB_ENABLED,
                    0
            ) == 1;
        } catch (Exception ignored) {
            // Unable to read global ADB setting
        }
        data.put("adbEnabled", adbEnabled);

        JSArray dataModes = new JSArray();
        boolean highRiskModeActive = false;
        if (usbIntent != null) {
            if (usbIntent.getBooleanExtra("mtp", false)) {
                dataModes.put("MTP (File Transfer)");
                if (usbConnected) highRiskModeActive = true;
            }
            if (usbIntent.getBooleanExtra("ptp", false)) {
                dataModes.put("PTP (Photo Transfer)");
                if (usbConnected) highRiskModeActive = true;
            }
            if (usbIntent.getBooleanExtra("adb", false)) {
                dataModes.put("ADB (USB Debugging)");
                if (usbConnected) highRiskModeActive = true;
            }
            if (usbIntent.getBooleanExtra("rndis", false)) {
                dataModes.put("RNDIS (USB Tethering)");
                if (usbConnected) highRiskModeActive = true;
            }
            if (usbIntent.getBooleanExtra("mass_storage", false)) {
                dataModes.put("Mass Storage");
                if (usbConnected) highRiskModeActive = true;
            }
            if (usbIntent.getBooleanExtra("midi", false)) {
                dataModes.put("MIDI");
            }
        }
        data.put("dataTransferModes", dataModes);

        JSArray attachedDevices = new JSArray();
        int accessoryCount = 0;
        boolean suspiciousInterface = false;
        try {
            UsbManager usbManager = (UsbManager) getContext().getSystemService(Context.USB_SERVICE);
            if (usbManager != null) {
                HashMap<String, UsbDevice> devices = usbManager.getDeviceList();
                if (devices != null) {
                    accessoryCount = devices.size();
                    for (UsbDevice device : devices.values()) {
                        String label = describeUsbDevice(device);
                        attachedDevices.put(label);
                        if (hasDataOrHidInterface(device)) {
                            suspiciousInterface = true;
                        }
                    }
                }
            }
        } catch (Exception ignored) {
            // UsbManager unavailable
        }
        data.put("usbAccessoryCount", accessoryCount);
        data.put("attachedDevices", attachedDevices);

        String riskLevel;
        if ((adbEnabled && (usbConnected || "USB".equals(pluggedType)))
                || highRiskModeActive
                || suspiciousInterface) {
            riskLevel = "warning";
        } else if ("USB".equals(pluggedType) || (usbConnected && usbConfigured) || hostConnected || adbEnabled) {
            riskLevel = "caution";
        } else {
            riskLevel = "safe";
        }
        data.put("riskLevel", riskLevel);
        data.put("checkedAtMs", System.currentTimeMillis());
        return data;
    }

    private String describeUsbDevice(UsbDevice device) {
        String classLabel = "USB peripheral";
        int count = device.getInterfaceCount();
        for (int i = 0; i < count; i++) {
            UsbInterface intf = device.getInterface(i);
            int cls = intf.getInterfaceClass();
            if (cls == UsbConstants.USB_CLASS_HID) {
                classLabel = "HID / Keyboard-like device";
                break;
            } else if (cls == UsbConstants.USB_CLASS_MASS_STORAGE) {
                classLabel = "Mass storage device";
                break;
            } else if (cls == UsbConstants.USB_CLASS_STILL_IMAGE) {
                classLabel = "Camera / MTP device";
                break;
            } else if (cls == UsbConstants.USB_CLASS_COMM) {
                classLabel = "Network / Serial interface";
                break;
            }
        }
        try {
            String product = device.getProductName();
            if (product != null && !product.trim().isEmpty()) {
                return product.trim() + " (" + classLabel + ")";
            }
        } catch (SecurityException ignored) {
            // Reading product name may require permission on newer Android versions
        }
        return classLabel;
    }

    private boolean hasDataOrHidInterface(UsbDevice device) {
        int count = device.getInterfaceCount();
        for (int i = 0; i < count; i++) {
            int cls = device.getInterface(i).getInterfaceClass();
            if (cls == UsbConstants.USB_CLASS_HID
                    || cls == UsbConstants.USB_CLASS_MASS_STORAGE
                    || cls == UsbConstants.USB_CLASS_COMM) {
                return true;
            }
        }
        return false;
    }

    private JSObject buildBatteryPayload(Intent intent) {
        JSObject data = new JSObject();

        int level = intent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
        int scale = intent.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
        int levelPct = (level >= 0 && scale > 0)
                ? Math.round((level * 100f) / scale)
                : -1;
        data.put("levelPct", levelPct);

        int status = intent.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
        boolean isCharging = status == BatteryManager.BATTERY_STATUS_CHARGING
                || status == BatteryManager.BATTERY_STATUS_FULL;
        data.put("isCharging", isCharging);
        data.put("pluggedType", getPluggedType(intent));

        int tempTenthsC = intent.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, -1);
        if (tempTenthsC >= 0) {
            data.put("temperatureC", Math.round(tempTenthsC) / 10.0);
        }

        int voltageMv = intent.getIntExtra(BatteryManager.EXTRA_VOLTAGE, -1);
        if (voltageMv > 0) {
            data.put("voltageMv", voltageMv);
        }

        int healthInt = intent.getIntExtra(BatteryManager.EXTRA_HEALTH, BatteryManager.BATTERY_HEALTH_UNKNOWN);
        String health;
        switch (healthInt) {
            case BatteryManager.BATTERY_HEALTH_GOOD:
                health = "Good";
                break;
            case BatteryManager.BATTERY_HEALTH_OVERHEAT:
                health = "Overheat";
                break;
            case BatteryManager.BATTERY_HEALTH_DEAD:
                health = "Dead";
                break;
            case BatteryManager.BATTERY_HEALTH_OVER_VOLTAGE:
                health = "Over voltage";
                break;
            case BatteryManager.BATTERY_HEALTH_COLD:
                health = "Cold";
                break;
            default:
                health = "Unknown";
                break;
        }
        data.put("health", health);

        String tech = intent.getStringExtra(BatteryManager.EXTRA_TECHNOLOGY);
        if (tech != null && !tech.isEmpty()) {
            data.put("technology", tech);
        }

        if (Build.VERSION.SDK_INT >= 34) {
            int cycleCount = intent.getIntExtra("android.os.extra.CYCLE_COUNT", -1);
            if (cycleCount >= 0) {
                data.put("cycleCount", cycleCount);
            }
        }

        BatteryManager bm = (BatteryManager) getContext().getSystemService(Context.BATTERY_SERVICE);
        if (bm != null) {
            int currentNow = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_NOW);
            if (currentNow != Integer.MIN_VALUE) {
                data.put("currentNowUa", currentNow);
            }

            int chargeCounterUah = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CHARGE_COUNTER);
            if (chargeCounterUah > 0 && chargeCounterUah != Integer.MIN_VALUE) {
                data.put("chargeCounterMah", Math.round(chargeCounterUah / 100.0) / 10.0);
            }
        }

        if (cachedDesignCapacityMah != null && cachedDesignCapacityMah >= 500) {
            data.put("designCapacityMah", cachedDesignCapacityMah);
        }

        data.put("manufacturer", Build.MANUFACTURER != null ? Build.MANUFACTURER : "");
        data.put("model", Build.MODEL != null ? Build.MODEL : "");

        return data;
    }

    /**
     * Uses Android's PowerProfile via reflection to read the manufacturer's
     * declared battery design capacity in mAh. Returns null if restricted.
     */
    private Integer readDesignCapacityMah() {
        try {
            Class<?> powerProfileClass = Class.forName("com.android.internal.os.PowerProfile");
            Constructor<?> constructor = powerProfileClass.getConstructor(Context.class);
            Object instance = constructor.newInstance(getContext());
            Method method = powerProfileClass.getMethod("getBatteryCapacity");
            Object result = method.invoke(instance);
            if (result instanceof Double) {
                double mah = (Double) result;
                if (mah >= 500 && mah <= 30000) {
                    return (int) Math.round(mah);
                }
            }
        } catch (Exception ignored) {
            // OEM or Android version restricts PowerProfile reflection
        }
        return null;
    }
}

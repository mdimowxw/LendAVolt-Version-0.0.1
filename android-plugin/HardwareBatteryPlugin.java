package com.lendavolt.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.BatteryManager;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.lang.reflect.Constructor;
import java.lang.reflect.Method;

/**
 * Native Capacitor plugin for reading Android hardware battery parameters:
 * level, charging state, plugged type, temperature, voltage, health,
 * technology, current, charge counter, cycle count (Android 14+), and
 * design capacity (mAh via PowerProfile reflection when permitted by OEM).
 *
 * Setup:
 * 1. Copy this file to:
 *    android/app/src/main/java/com/lendavolt/app/HardwareBatteryPlugin.java
 * 2. In MainActivity.java, add inside onCreate (before super.onCreate):
 *    registerPlugin(HardwareBatteryPlugin.class);
 */
@CapacitorPlugin(name = "HardwareBattery")
public class HardwareBatteryPlugin extends Plugin {

    private BroadcastReceiver batteryReceiver;
    private Integer cachedDesignCapacityMah = null;

    @Override
    public void load() {
        cachedDesignCapacityMah = readDesignCapacityMah();
        batteryReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent != null) {
                    notifyListeners("batteryChange", buildBatteryPayload(intent));
                }
            }
        };
        IntentFilter filter = new IntentFilter(Intent.ACTION_BATTERY_CHANGED);
        if (Build.VERSION.SDK_INT >= 33) {
            getContext().registerReceiver(batteryReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            getContext().registerReceiver(batteryReceiver, filter);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (batteryReceiver != null) {
            try {
                getContext().unregisterReceiver(batteryReceiver);
            } catch (IllegalArgumentException ignored) {
                // Receiver was already unregistered
            }
            batteryReceiver = null;
        }
        super.handleOnDestroy();
    }

    @PluginMethod
    public void getBatteryInfo(PluginCall call) {
        IntentFilter filter = new IntentFilter(Intent.ACTION_BATTERY_CHANGED);
        Intent intent = Build.VERSION.SDK_INT >= 33
                ? getContext().registerReceiver(null, filter, Context.RECEIVER_NOT_EXPORTED)
                : getContext().registerReceiver(null, filter);

        if (intent == null) {
            call.reject("Unable to read Android battery status");
            return;
        }
        call.resolve(buildBatteryPayload(intent));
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

        int plugged = intent.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0);
        String pluggedType = "Unplugged";
        if (plugged == BatteryManager.BATTERY_PLUGGED_AC) {
            pluggedType = "AC";
        } else if (plugged == BatteryManager.BATTERY_PLUGGED_USB) {
            pluggedType = "USB";
        } else if (plugged == BatteryManager.BATTERY_PLUGGED_WIRELESS) {
            pluggedType = "Wireless";
        }
        data.put("pluggedType", pluggedType);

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

"""
IntelliMaint AI - Simulation Engine
Generates realistic synthetic sensor data for 5 industrial machines.
Supports Normal, Warning, and Critical operating modes with scenario injection.
"""
from __future__ import annotations

import random
import math
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple

# Machine baseline profiles: (machine_id, name, type, baselines, wear_rate)
MACHINE_DEFINITIONS = [
    {
        "machine_id": "M-101",
        "name": "Drive Motor A",
        "machine_type": "Industrial Motor",
        "location": "Line 1 - Cell A",
        "criticality": "high",
        "baselines": {
            "temperature": 68.0,    # °C
            "vibration": 2.1,       # mm/s
            "sound": 78.0,          # dB
            "rpm": 1750.0,          # RPM
            "pressure": 4.2,        # bar
            "current": 12.5,        # Amps
        },
        "noise": {
            "temperature": 1.5,
            "vibration": 0.2,
            "sound": 2.0,
            "rpm": 30.0,
            "pressure": 0.15,
            "current": 0.4,
        },
        "wear_rate": 0.008,
    },
    {
        "machine_id": "M-102",
        "name": "Centrifugal Pump B",
        "machine_type": "Centrifugal Pump",
        "location": "Line 2 - Cell B",
        "criticality": "critical",
        "baselines": {
            "temperature": 72.0,
            "vibration": 3.4,
            "sound": 82.0,
            "rpm": 2900.0,
            "pressure": 5.1,
            "current": 14.2,
        },
        "noise": {
            "temperature": 2.0,
            "vibration": 0.3,
            "sound": 2.5,
            "rpm": 45.0,
            "pressure": 0.2,
            "current": 0.5,
        },
        "wear_rate": 0.012,
    },
    {
        "machine_id": "M-103",
        "name": "Air Compressor C",
        "machine_type": "Industrial Compressor",
        "location": "Line 1 - Cell C",
        "criticality": "high",
        "baselines": {
            "temperature": 80.0,
            "vibration": 4.2,
            "sound": 88.0,
            "rpm": 1450.0,
            "pressure": 7.5,
            "current": 16.8,
        },
        "noise": {
            "temperature": 2.5,
            "vibration": 0.4,
            "sound": 3.0,
            "rpm": 40.0,
            "pressure": 0.25,
            "current": 0.6,
        },
        "wear_rate": 0.015,
    },
    {
        "machine_id": "M-104",
        "name": "Conveyor Line D",
        "machine_type": "Conveyor System",
        "location": "Line 3 - Cell D",
        "criticality": "medium",
        "baselines": {
            "temperature": 55.0,
            "vibration": 1.8,
            "sound": 72.0,
            "rpm": 900.0,
            "pressure": 2.8,
            "current": 8.4,
        },
        "noise": {
            "temperature": 1.2,
            "vibration": 0.15,
            "sound": 1.8,
            "rpm": 20.0,
            "pressure": 0.1,
            "current": 0.3,
        },
        "wear_rate": 0.006,
    },
    {
        "machine_id": "M-105",
        "name": "Cooling Fan E",
        "machine_type": "Industrial Fan",
        "location": "Line 2 - Cell E",
        "criticality": "medium",
        "baselines": {
            "temperature": 45.0,
            "vibration": 1.2,
            "sound": 68.0,
            "rpm": 3200.0,
            "pressure": 1.5,
            "current": 5.2,
        },
        "noise": {
            "temperature": 1.0,
            "vibration": 0.1,
            "sound": 1.5,
            "rpm": 50.0,
            "pressure": 0.08,
            "current": 0.2,
        },
        "wear_rate": 0.007,
    },
]

SENSOR_KEYS = ["temperature", "vibration", "sound", "rpm", "pressure", "current"]


def clamp(value: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, value))


def generate_single_reading(
    machine_def: dict,
    timestamp: datetime,
    operating_hours: float,
    scenario: Optional[dict] = None,
    mode: str = "normal",
) -> dict:
    """Produce one realistic sensor reading for a machine."""
    base = machine_def["baselines"]
    noise = machine_def["noise"]
    wear = machine_def["wear_rate"]

    # Gradual wear drift over operating hours
    wear_factor = 1.0 + (wear * operating_hours / 1000.0)

    reading = {"timestamp": timestamp, "source": "simulated"}

    for key in SENSOR_KEYS:
        nominal = base[key]
        n = noise[key]

        # Scenario / mode modifiers
        mult = 1.0
        add = 0.0
        if scenario and key in scenario.get("sensor_modifiers", {}):
            mod = scenario["sensor_modifiers"][key]
            mult *= mod.get("mult", 1.0)
            add += mod.get("add", 0.0)

        # Mode-level drift
        if mode == "warning":
            if key in ("vibration", "temperature"):
                mult *= 1.25
            if key == "rpm":
                mult *= 0.95
        elif mode == "critical":
            if key == "vibration":
                mult *= 2.1
            if key == "temperature":
                mult *= 1.35
            if key == "rpm":
                mult *= 0.85

        value = nominal * mult * wear_factor + add + random.gauss(0, n)

        # Physical sanity clamps
        if key == "rpm":
            value = clamp(value, 100, 5000)
        elif key == "temperature":
            value = clamp(value, 30, 130)
        elif key == "vibration":
            value = clamp(value, 0.1, 25)
        elif key == "pressure":
            value = clamp(value, 0.5, 15)
        elif key == "current":
            value = clamp(value, 1, 40)
        elif key == "sound":
            value = clamp(value, 40, 120)

        reading[key] = round(value, 2)

    reading["operating_hours"] = round(operating_hours, 2)
    return reading


def generate_historical_dataset(
    days: int = 30, readings_per_day: int = 48
) -> List[dict]:
    """Generate a historical dataset for training & seeding."""
    records: List[dict] = []
    now = datetime.utcnow()
    interval_minutes = int((24 * 60) / readings_per_day)

    for md in MACHINE_DEFINITIONS:
        op_hours = 0.0
        for day in range(days, 0, -1):
            for i in range(readings_per_day):
                ts = now - timedelta(
                    days=day, hours=0, minutes=i * interval_minutes
                )
                # Mostly normal, sprinkle some warning/critical for variety
                mode = "normal"
                if random.random() < 0.08:
                    mode = random.choice(["warning", "critical"])
                rec = generate_single_reading(md, ts, op_hours, mode=mode)
                rec["machine_id"] = md["machine_id"]
                records.append(rec)
                op_hours += (interval_minutes / 60.0)

    return records


# ---------------------------------------------------------------------------
# Scenario definitions (What-If & manual triggers)
# ---------------------------------------------------------------------------
SCENARIOS = {
    "bearing_degradation": {
        "label": "Bearing Degradation",
        "description": "Gradual bearing wear increases vibration and temperature.",
        "duration_ticks": 30,
        "sensor_modifiers": {
            "vibration": {"mult": 1.0, "add": 0.0},  # ramped per tick
            "temperature": {"mult": 1.0, "add": 0.0},
        },
    },
    "temperature_spike": {
        "label": "Temperature Spike",
        "description": "Cooling system failure causes rapid temperature rise.",
        "duration_ticks": 10,
        "sensor_modifiers": {
            "temperature": {"mult": 1.0, "add": 0.0},
        },
    },
    "vibration_surge": {
        "label": "Vibration Surge",
        "description": "Imbalance or misalignment causes vibration to double.",
        "duration_ticks": 15,
        "sensor_modifiers": {
            "vibration": {"mult": 1.0, "add": 0.0},
        },
    },
    "sensor_failure": {
        "label": "Sensor Disconnection",
        "description": "A sensor drops offline (readings become null/stale).",
        "duration_ticks": 20,
        "sensor_modifiers": {},
    },
    "continuous_operation": {
        "label": "Continuous Operation (+100h)",
        "description": "Machine runs 100 more hours without maintenance.",
        "duration_ticks": 1,
        "sensor_modifiers": {},
        "operating_hours_add": 100.0,
    },
    "delayed_maintenance": {
        "label": "Maintenance Delayed (+48h)",
        "description": "Scheduled maintenance postponed by 48 hours.",
        "duration_ticks": 1,
        "sensor_modifiers": {},
        "operating_hours_add": 48.0,
    },
}


def get_scenario_modifiers(scenario_name: str, tick: int, total_ticks: int) -> dict:
    """Return ramped sensor modifiers for a scenario at a given tick."""
    mods: Dict[str, dict] = {}
    if scenario_name == "bearing_degradation":
        progress = tick / max(total_ticks - 1, 1)
        mods["vibration"] = {"mult": 1.0 + 1.8 * progress, "add": 0.0}
        mods["temperature"] = {"mult": 1.0 + 0.3 * progress, "add": 0.0}
        mods["sound"] = {"mult": 1.0 + 0.15 * progress, "add": 0.0}
    elif scenario_name == "temperature_spike":
        progress = tick / max(total_ticks - 1, 1)
        mods["temperature"] = {"mult": 1.0 + 0.45 * progress, "add": 15.0 * progress}
    elif scenario_name == "vibration_surge":
        progress = tick / max(total_ticks - 1, 1)
        mods["vibration"] = {"mult": 1.0 + 1.0 * progress, "add": 0.0}
    return mods


def apply_scenario_to_reading(
    reading: dict, scenario_name: str, tick: int, total_ticks: int
) -> dict:
    mods = get_scenario_modifiers(scenario_name, tick, total_ticks)
    for key, mod in mods.items():
        if key in reading:
            reading[key] = round(reading[key] * mod.get("mult", 1.0) + mod.get("add", 0.0), 2)
    return reading

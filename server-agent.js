const express = require('express');
const { exec, spawn } = require('child_process');
const cors = require('cors');
const http = require('http');
const WebSocket = require('ws');

const app = express();
const port = 3210;

app.use(cors());
app.use(express.json());

// Helper to execute ADB commands
const adbExec = (command) => {
    return new Promise((resolve, reject) => {
        exec(`adb ${command}`, (error, stdout, stderr) => {
            if (error) {
                reject(stderr || error.message);
                return;
            }
            resolve(stdout.trim());
        });
    });
};

// 1. Get List of Devices
app.get('/devices', async (req, res) => {
    try {
        const output = await adbExec('devices');
        const lines = output.split('\n').slice(1);
        const devices = lines
            .filter(line => line.includes('\tdevice'))
            .map(line => line.split('\t')[0]);
        res.json({ devices });
    } catch (err) {
        res.status(500).json({ error: err.toString() });
    }
});

// 2. Get Device Properties (getprop)
app.get('/device/:serial/props', async (req, res) => {
    const { serial } = req.params;
    try {
        const output = await adbExec(`-s ${serial} shell getprop`);
        const props = {};
        const regex = /\[(.*?)\]: \[(.*?)\]/g;
        let match;
        while ((match = regex.exec(output)) !== null) {
            props[match[1]] = match[2];
        }
        res.json({
            manufacturer: props['ro.product.manufacturer'] || null,
            brand: props['ro.product.brand'] || null,
            model: props['ro.product.model'] || null,
            device: props['ro.product.device'] || null,
            android_version: props['ro.build.version.release'] || null,
            sdk_version: props['ro.build.version.sdk'] || null,
            build_fingerprint: props['ro.build.fingerprint'] || null,
            serial_number: props['ro.serialno'] || serial,
            encryption_status: props['ro.crypto.state'] || null,
            bootloader_state: props['ro.boot.verifiedbootstate'] || props['ro.boot.flash.locked'] || null,
            kernel_version: props['ro.kernel.version'] || null
        });
    } catch (err) {
        res.status(500).json({ error: err.toString() });
    }
});

// 3. Diagnostics
app.get('/device/:serial/diagnostics', async (req, res) => {
    const { serial } = req.params;
    try {
        const [battery, wmSize, cpu, storage, uptime, gpu] = await Promise.all([
            adbExec(`-s ${serial} shell dumpsys battery`),
            adbExec(`-s ${serial} shell wm size`),
            adbExec(`-s ${serial} shell cat /proc/cpuinfo | grep "Hardware" || getprop ro.board.platform`),
            adbExec(`-s ${serial} shell df -h /data | tail -1`),
            adbExec(`-s ${serial} shell uptime`),
            adbExec(`-s ${serial} shell getprop ro.hardware.egl || echo "Unknown"`)
        ]);

        res.json({
            battery,
            wmSize,
            cpu,
            storage,
            uptime,
            gpu
        });
    } catch (err) {
        res.status(500).json({ error: err.toString() });
    }
});

// 4. Bug Report
app.get('/device/:serial/bugreport', (req, res) => {
    const { serial } = req.params;
    const filename = `bugreport_${serial}_${Date.now()}.zip`;
    // We use spawn for long running tasks
    const child = spawn('adb', ['-s', serial, 'bugreport', filename]);
    
    res.json({ message: "Bug report started", filename });
});

// 5. Input Control
app.post('/device/:serial/input', async (req, res) => {
    const { serial } = req.params;
    const { action, x, y, x2, y2, duration } = req.body;
    try {
        if (action === 'tap') {
            await adbExec(`-s ${serial} shell input tap ${x} ${y}`);
        } else if (action === 'swipe') {
            await adbExec(`-s ${serial} shell input swipe ${x} ${y} ${x2} ${y2} ${duration || 300}`);
        }
        res.json({ status: 'ok' });
    } catch (err) {
        res.status(500).json({ error: err.toString() });
    }
});

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

wss.on('connection', (ws, req) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const serial = url.searchParams.get('serial');
    const quality = url.searchParams.get('quality') || 'low'; // low or high

    if (!serial) {
        ws.close();
        return;
    }

    console.log(`Mirroring started for ${serial}`);
    let isStreaming = true;

    const streamFrames = async () => {
        while (isStreaming && ws.readyState === WebSocket.OPEN) {
            try {
                // Use screencap for simplicity. For higher performance, scrcpy-server is better but requires more setup.
                // We'll use a slightly optimized command
                const adbProcess = spawn('adb', ['-s', serial, 'exec-out', 'screencap', '-p']);
                const chunks = [];
                
                adbProcess.stdout.on('data', (chunk) => {
                    chunks.push(chunk);
                });

                await new Promise((resolve) => {
                    adbProcess.on('close', resolve);
                });

                if (chunks.length > 0) {
                    const buffer = Buffer.concat(chunks);
                    ws.send(buffer);
                }

                // Control frame rate based on quality
                await new Promise(r => setTimeout(r, quality === 'high' ? 100 : 300));
            } catch (err) {
                console.error("Streaming error:", err);
                break;
            }
        }
    };

    streamFrames();

    ws.on('close', () => {
        isStreaming = false;
        console.log(`Mirroring stopped for ${serial}`);
    });
});

server.listen(port, () => {
    console.log(`Mobifix Desktop Agent running at http://localhost:${port}`);
});

(function() {
    // ----- canvas -----
    const canvas = document.getElementById('topologyCanvas');
    const ctx = canvas.getContext('2d');

    // ----- state -----
    let nodes = [];
    let edges = [];
    let nextNodeId = 1;

    let selectedNodeId = null;
    let dragTargetId = null;
    let dragOffset = { x: 0, y: 0 };
    let mouseDownNodeId = null;
    let lastSelectedId = null;

    // ----- helpers -----
    function getNodeById(id) { return nodes.find(n => n.id === id); }

    // ----- icon mapping (FontAwesome) with attractive modern icons -----
    function getIconForType(type) {
        const map = {
            'router': '\uf8d0',
            'switch': '\uf6a9',
            'loadbalancer': '\uf3e6',
            'server': '\uf233',
            'database': '\uf1c0',
            'workstation': '\uf108',
            'vpn': '\uf3ed',
            'amp': '\uf3ed',
            'iot': '\uf2db',
            'wap': '\uf1eb',
            'internet': '\uf0ac'
        };
        return map[type] || '\uf1e6';
    }

    // ----- color utils with gradient support -----
    function lightenColor(hex, amt) {
        let r = parseInt(hex.slice(1,3), 16);
        let g = parseInt(hex.slice(3,5), 16);
        let b = parseInt(hex.slice(5,7), 16);
        r = Math.min(255, r + amt);
        g = Math.min(255, g + amt);
        b = Math.min(255, b + amt);
        return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }

    // ----- drawing with enhanced labels (attractive & aligned) -----
    function drawTopology() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // background subtle grid
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.02)';
        ctx.lineWidth = 0.5;
        for (let i = 0; i < canvas.width; i += 40) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, canvas.height);
            ctx.stroke();
        }
        for (let i = 0; i < canvas.height; i += 40) {
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(canvas.width, i);
            ctx.stroke();
        }
        ctx.restore();

        // edges with glow
        for (let e of edges) {
            const src = getNodeById(e.sourceId);
            const tgt = getNodeById(e.targetId);
            if (!src || !tgt) continue;
            ctx.save();
            ctx.shadowColor = 'rgba(26, 95, 180, 0.25)';
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.moveTo(src.x, src.y);
            ctx.lineTo(tgt.x, tgt.y);
            ctx.strokeStyle = '#4a85c9';
            ctx.lineWidth = 2.8;
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.restore();

            // mid dot with glow
            const midX = (src.x + tgt.x) / 2;
            const midY = (src.y + tgt.y) / 2;
            ctx.save();
            ctx.shadowColor = 'rgba(26, 95, 180, 0.3)';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(midX, midY, 5, 0, 2 * Math.PI);
            ctx.fillStyle = '#4a85c9';
            ctx.fill();
            ctx.restore();
        }

        // nodes with attractive gradients and aligned labels
        for (let n of nodes) {
            const isSelected = (n.id === selectedNodeId);
            const radius = n.radius || 36;
            const color = n.color || '#3a7bb5';

            // shadow + gradient
            ctx.save();
            ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
            ctx.shadowBlur = 25;
            ctx.shadowOffsetY = 5;

            const grad = ctx.createRadialGradient(
                n.x - 12, n.y - 12, 8,
                n.x, n.y, radius + 14
            );
            grad.addColorStop(0, lightenColor(color, 60));
            grad.addColorStop(0.6, color);
            grad.addColorStop(1, lightenColor(color, -30));

            ctx.beginPath();
            ctx.arc(n.x, n.y, radius, 0, 2 * Math.PI);
            ctx.fillStyle = grad;
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.shadowOffsetY = 0;
            ctx.restore();

            // outer glow ring
            ctx.save();
            ctx.shadowColor = isSelected ? 'rgba(247, 201, 72, 0.5)' : 'rgba(255,255,255,0.05)';
            ctx.shadowBlur = isSelected ? 25 : 8;
            ctx.strokeStyle = isSelected ? '#f7c948' : 'rgba(255,255,255,0.15)';
            ctx.lineWidth = isSelected ? 4 : 2;
            ctx.beginPath();
            ctx.arc(n.x, n.y, radius + 2, 0, 2 * Math.PI);
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.restore();

            // icon with glow
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,0.5)';
            ctx.shadowBlur = 12;
            ctx.font = '24px "Font Awesome 6 Free"';
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(getIconForType(n.type), n.x, n.y - 1);
            ctx.shadowBlur = 0;
            ctx.restore();

            // ----- ATTRACTIVE LABEL with background pill (aligned) -----
            const labelText = n.label || n.type;
            ctx.save();
            
            // measure text for background pill
            ctx.font = 'bold 11px "Inter", "Segoe UI", sans-serif';
            const metrics = ctx.measureText(labelText);
            const textWidth = metrics.width;
            const padX = 12;
            const padY = 6;
            const labelY = n.y + radius + 18;
            const bgWidth = textWidth + padX * 2;
            const bgHeight = 22;
            const bgX = n.x - bgWidth / 2;
            const bgY = labelY - 10;

            // background pill with blur
            ctx.shadowColor = 'rgba(0,0,0,0.6)';
            ctx.shadowBlur = 16;
            ctx.fillStyle = 'rgba(13, 26, 46, 0.75)';
            ctx.beginPath();
            ctx.roundRect(bgX, bgY, bgWidth, bgHeight, 12);
            ctx.fill();
            ctx.shadowBlur = 0;

            // border glow
            ctx.strokeStyle = 'rgba(255,255,255,0.08)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(bgX, bgY, bgWidth, bgHeight, 12);
            ctx.stroke();

            // label text (clean white with subtle shadow)
            ctx.shadowColor = 'rgba(0,0,0,0.3)';
            ctx.shadowBlur = 4;
            ctx.fillStyle = '#f0f7ff';
            ctx.font = 'bold 11px "Inter", "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(labelText, n.x, labelY);
            ctx.shadowBlur = 0;
            ctx.restore();

            // selection ring (dashed, outside)
            if (isSelected) {
                ctx.save();
                ctx.setLineDash([5, 7]);
                ctx.strokeStyle = '#f5b042';
                ctx.lineWidth = 2.8;
                ctx.shadowColor = 'rgba(245, 176, 66, 0.3)';
                ctx.shadowBlur = 16;
                ctx.beginPath();
                ctx.arc(n.x, n.y, radius + 12, 0, 2 * Math.PI);
                ctx.stroke();
                ctx.restore();
            }
        }

        // update status
        document.getElementById('nodeCount').innerText = nodes.length;
        document.getElementById('edgeCount').innerText = edges.length;
    }

    // helper for roundRect
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
        if (w < 2 * r) r = w / 2;
        if (h < 2 * r) r = h / 2;
        this.moveTo(x + r, y);
        this.lineTo(x + w - r, y);
        this.quadraticCurveTo(x + w, y, x + w, y + r);
        this.lineTo(x + w, y + h - r);
        this.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        this.lineTo(x + r, y + h);
        this.quadraticCurveTo(x, y + h, x, y + h - r);
        this.lineTo(x, y + r);
        this.quadraticCurveTo(x, y, x + r, y);
        return this;
    };

    // ----- add node with better default positions (grid-aligned) -----
    function addNode(type, x, y, customLabel = null, color = null, radius = null) {
        const labelMap = {
            router: 'Router', switch: 'Switch', loadbalancer: 'LB', server: 'Server',
            database: 'DB', workstation: 'WS', vpn: 'VPN', amp: 'AMP',
            iot: 'IoT', wap: 'WAP', internet: 'Internet'
        };
        const colorMap = {
            router: '#1f5f9e', switch: '#2b7a6a', loadbalancer: '#b87333',
            server: '#6a4f7e', database: '#b15a3a', workstation: '#3f6f8a',
            vpn: '#1f7a7a', amp: '#8e44ad', iot: '#5d6d7e', wap: '#2980b9',
            internet: '#1a6e8a'
        };
        
        // Snap to grid (20px) for cleaner alignment
        const snap = 20;
        const snappedX = Math.round(x / snap) * snap;
        const snappedY = Math.round(y / snap) * snap;
        
        const node = {
            id: nextNodeId++,
            x: Math.min(canvas.width - 50, Math.max(50, snappedX)),
            y: Math.min(canvas.height - 50, Math.max(50, snappedY)),
            type: type,
            label: customLabel || labelMap[type] || type,
            color: color || colorMap[type] || '#3a7bb5',
            radius: radius || 36
        };
        nodes.push(node);
        drawTopology();
        return node;
    }

    // ----- hit test -----
    function hitTestNode(mx, my) {
        for (let i = nodes.length - 1; i >= 0; i--) {
            const n = nodes[i];
            const dx = mx - n.x, dy = my - n.y;
            if (Math.sqrt(dx*dx + dy*dy) <= (n.radius || 36) + 10) return n;
        }
        return null;
    }

    // ----- connection logic -----
    function startConnection(nodeId) {
        if (selectedNodeId === nodeId) {
            selectedNodeId = null;
            document.getElementById('connectionHint').innerHTML = `<i class="fas fa-arrow-pointer"></i> Click node → drag to connect`;
            updatePropertiesPanel(null);
            drawTopology();
            return;
        }
        if (selectedNodeId !== null) {
            const src = getNodeById(selectedNodeId);
            const tgt = getNodeById(nodeId);
            if (src && tgt && src.id !== tgt.id) {
                const exists = edges.some(e =>
                    (e.sourceId === src.id && e.targetId === tgt.id) ||
                    (e.sourceId === tgt.id && e.targetId === src.id)
                );
                if (!exists) edges.push({ sourceId: src.id, targetId: tgt.id });
            }
            selectedNodeId = null;
            document.getElementById('connectionHint').innerHTML = `<i class="fas fa-arrow-pointer"></i> Click node → drag to connect`;
            updatePropertiesPanel(null);
            drawTopology();
            return;
        }
        selectedNodeId = nodeId;
        document.getElementById('connectionHint').innerHTML = `<i class="fas fa-link"></i> Select target node (click to connect)`;
        updatePropertiesPanel(nodeId);
        drawTopology();
    }

    // ----- properties panel -----
    function updatePropertiesPanel(nodeId) {
        const node = nodeId ? getNodeById(nodeId) : null;
        const display = document.getElementById('selectedNodeIdDisplay');
        if (!node) {
            display.innerText = 'none';
            document.getElementById('nodeLabelInput').value = '';
            document.getElementById('nodeColorInput').value = '#3a7bb5';
            document.getElementById('nodeSizeSelect').value = '36';
            lastSelectedId = null;
            return;
        }
        lastSelectedId = node.id;
        display.innerText = `ID: ${node.id} (${node.type})`;
        document.getElementById('nodeLabelInput').value = node.label || '';
        document.getElementById('nodeColorInput').value = node.color || '#3a7bb5';
        document.getElementById('nodeSizeSelect').value = node.radius || 36;
    }

    function applyProperties() {
        if (lastSelectedId === null) return;
        const node = getNodeById(lastSelectedId);
        if (!node) return;
        node.label = document.getElementById('nodeLabelInput').value.trim() || node.type;
        node.color = document.getElementById('nodeColorInput').value;
        node.radius = parseInt(document.getElementById('nodeSizeSelect').value, 10);
        drawTopology();
        updatePropertiesPanel(lastSelectedId);
    }

    // ----- delete selected -----
    function deleteSelected() {
        const id = selectedNodeId !== null ? selectedNodeId : lastSelectedId;
        if (id === null) return;
        edges = edges.filter(e => e.sourceId !== id && e.targetId !== id);
        nodes = nodes.filter(n => n.id !== id);
        if (selectedNodeId === id) selectedNodeId = null;
        if (lastSelectedId === id) lastSelectedId = null;
        document.getElementById('connectionHint').innerHTML = `<i class="fas fa-arrow-pointer"></i> Click node → drag to connect`;
        updatePropertiesPanel(null);
        drawTopology();
    }

    // ----- duplicate -----
    function duplicateSelected() {
        if (lastSelectedId === null) return;
        const src = getNodeById(lastSelectedId);
        if (!src) return;
        const newNode = addNode(src.type, src.x + 60, src.y + 50, src.label + '-copy', src.color, src.radius);
        selectedNodeId = newNode.id;
        updatePropertiesPanel(newNode.id);
        drawTopology();
    }

    // ----- clear -----
    function clearAll() {
        nodes = [];
        edges = [];
        selectedNodeId = null;
        lastSelectedId = null;
        nextNodeId = 1;
        document.getElementById('connectionHint').innerHTML = `<i class="fas fa-arrow-pointer"></i> Click node → drag to connect`;
        updatePropertiesPanel(null);
        drawTopology();
    }

    // ----- export / import -----
    function exportData() {
        const data = { nodes: nodes.map(n => ({ id: n.id, type: n.type, label: n.label, x: n.x, y: n.y, color: n.color, radius: n.radius })), edges: edges.map(e => ({ source: e.sourceId, target: e.targetId })) };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `topology_${new Date().toISOString().slice(0,10)}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
    }

    function importData() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                try {
                    const data = JSON.parse(ev.target.result);
                    if (!data.nodes) throw new Error('invalid');
                    nodes = [];
                    edges = [];
                    selectedNodeId = null;
                    lastSelectedId = null;
                    nextNodeId = 1;
                    for (let n of data.nodes) {
                        nodes.push({ id: n.id || nextNodeId++, type: n.type || 'server', label: n.label || n.type || 'node', x: n.x || 100, y: n.y || 100, color: n.color || '#3a7bb5', radius: n.radius || 36 });
                    }
                    for (let e of data.edges) {
                        edges.push({ sourceId: e.source, targetId: e.target });
                    }
                    const maxId = nodes.reduce((a, n) => Math.max(a, n.id), 0);
                    nextNodeId = maxId + 1;
                    drawTopology();
                    updatePropertiesPanel(null);
                    document.getElementById('connectionHint').innerHTML = `<i class="fas fa-arrow-pointer"></i> Click node → drag to connect`;
                } catch (err) { alert('Invalid JSON'); }
            };
            reader.readAsText(file);
        };
        input.click();
    }

    // ----- SVG / PNG export -----
    function exportSvg() {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        svg.setAttribute('width', canvas.width);
        svg.setAttribute('height', canvas.height);
        svg.setAttribute('viewBox', `0 0 ${canvas.width} ${canvas.height}`);
        const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        bg.setAttribute('width', canvas.width);
        bg.setAttribute('height', canvas.height);
        bg.setAttribute('fill', '#0d1a2e');
        svg.appendChild(bg);
        for (let e of edges) {
            const src = getNodeById(e.sourceId);
            const tgt = getNodeById(e.targetId);
            if (!src || !tgt) continue;
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', src.x);
            line.setAttribute('y1', src.y);
            line.setAttribute('x2', tgt.x);
            line.setAttribute('y2', tgt.y);
            line.setAttribute('stroke', '#4a85c9');
            line.setAttribute('stroke-width', '2.5');
            svg.appendChild(line);
        }
        for (let n of nodes) {
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', n.x);
            circle.setAttribute('cy', n.y);
            circle.setAttribute('r', n.radius || 36);
            circle.setAttribute('fill', n.color || '#3a7bb5');
            circle.setAttribute('stroke', 'rgba(255,255,255,0.2)');
            circle.setAttribute('stroke-width', '2');
            svg.appendChild(circle);
            // label with background
            const labelText = n.label || n.type;
            const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            text.setAttribute('x', n.x);
            text.setAttribute('y', n.y + (n.radius || 36) + 18);
            text.setAttribute('text-anchor', 'middle');
            text.setAttribute('fill', '#f0f7ff');
            text.setAttribute('font-size', '11');
            text.setAttribute('font-family', 'Inter, sans-serif');
            text.setAttribute('font-weight', 'bold');
            text.textContent = labelText;
            svg.appendChild(text);
        }
        const serializer = new XMLSerializer();
        const svgStr = serializer.serializeToString(svg);
        const blob = new Blob([svgStr], { type: 'image/svg+xml' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'topology.svg';
        a.click();
        URL.revokeObjectURL(a.href);
    }

    function exportPng() {
        const link = document.createElement('a');
        link.download = 'topology.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
    }

    // ----- canvas events -----
    function handleMouseDown(e) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const mx = (e.clientX - rect.left) * scaleX;
        const my = (e.clientY - rect.top) * scaleY;
        const hit = hitTestNode(mx, my);
        if (hit) {
            mouseDownNodeId = hit.id;
            dragOffset.x = mx - hit.x;
            dragOffset.y = my - hit.y;
            dragTargetId = hit.id;
            if (e.shiftKey) {
                selectedNodeId = null;
                updatePropertiesPanel(hit.id);
                drawTopology();
                return;
            }
        } else {
            mouseDownNodeId = null;
            dragTargetId = null;
            if (selectedNodeId !== null) {
                selectedNodeId = null;
                document.getElementById('connectionHint').innerHTML = `<i class="fas fa-arrow-pointer"></i> Click node → drag to connect`;
                updatePropertiesPanel(null);
                drawTopology();
            }
        }
    }

    function handleMouseMove(e) {
        if (dragTargetId === null) return;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const mx = (e.clientX - rect.left) * scaleX;
        const my = (e.clientY - rect.top) * scaleY;
        const node = getNodeById(dragTargetId);
        if (!node) return;
        // Snap to grid while dragging
        const snap = 20;
        node.x = Math.min(canvas.width - 40, Math.max(40, Math.round((mx - dragOffset.x) / snap) * snap));
        node.y = Math.min(canvas.height - 40, Math.max(40, Math.round((my - dragOffset.y) / snap) * snap));
        drawTopology();
    }

    function handleMouseUp(e) {
        if (dragTargetId !== null) {
            const node = getNodeById(dragTargetId);
            if (node) {
                const rect = canvas.getBoundingClientRect();
                const scaleX = canvas.width / rect.width;
                const scaleY = canvas.height / rect.height;
                const mx = (e.clientX - rect.left) * scaleX;
                const my = (e.clientY - rect.top) * scaleY;
                const dx = mx - node.x, dy = my - node.y;
                if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && !e.shiftKey) {
                    startConnection(node.id);
                }
            }
            dragTargetId = null;
            mouseDownNodeId = null;
        }
    }

    // ----- palette drag -----
    function setupPalette() {
        document.querySelectorAll('.device-item').forEach(item => {
            item.addEventListener('mousedown', function(e) {
                e.preventDefault();
                const type = this.dataset.type;
                const rect = canvas.getBoundingClientRect();
                const scaleX = canvas.width / rect.width;
                const scaleY = canvas.height / rect.height;
                let cx = (e.clientX - rect.left) * scaleX;
                let cy = (e.clientY - rect.top) * scaleY;
                cx = Math.min(canvas.width - 60, Math.max(60, cx));
                cy = Math.min(canvas.height - 60, Math.max(60, cy));
                addNode(type, cx, cy);
            });
        });
        document.querySelectorAll('.zone-item').forEach(item => {
            item.addEventListener('click', function() {
                const zone = this.dataset.zone;
                const rect = canvas.getBoundingClientRect();
                const scaleX = canvas.width / rect.width;
                const scaleY = canvas.height / rect.height;
                let cx = (rect.width / 2) * scaleX;
                let cy = (rect.height / 2) * scaleY;
                const colorMap = { dmz: '#e67e22', vlan: '#3498db', prod: '#2ecc71' };
                const labelMap = { dmz: 'DMZ', vlan: 'VLAN', prod: 'Production' };
                const node = addNode('server', cx + (Math.random()*60-30), cy + (Math.random()*60-30), labelMap[zone] || zone, colorMap[zone] || '#3a7bb5', 38);
                node.type = 'zone';
                drawTopology();
            });
        });
    }

    // ----- clean sample topology (aligned grid) -----
    function initSample() {
        // Aligned positions on a grid
        const r1 = addNode('router', 140, 160, 'Core-R1', '#1f5f9e', 40);
        const s1 = addNode('switch', 380, 100, 'SW-D1', '#2b7a6a', 36);
        const s2 = addNode('switch', 380, 280, 'SW-D2', '#2b7a6a', 36);
        const lb = addNode('loadbalancer', 580, 180, 'LB-Prod', '#b87333', 36);
        const w1 = addNode('workstation', 780, 80, 'WS-1', '#3f6f8a', 32);
        const w2 = addNode('workstation', 780, 180, 'WS-2', '#3f6f8a', 32);
        const w3 = addNode('workstation', 780, 280, 'WS-3', '#3f6f8a', 32);
        const db = addNode('database', 580, 380, 'DB-Master', '#b15a3a', 34);
        const sv = addNode('server', 200, 420, 'Web-Srv', '#6a4f7e', 36);
        const fw = addNode('vpn', 440, 440, 'VPN-GW', '#1f7a7a', 34);
        const ap = addNode('wap', 640, 440, 'AP-1', '#2980b9', 32);
        const amp = addNode('amp', 280, 300, 'AMP-Malware', '#8e44ad', 32);

        edges.push({ sourceId: r1.id, targetId: s1.id });
        edges.push({ sourceId: r1.id, targetId: s2.id });
        edges.push({ sourceId: r1.id, targetId: fw.id });
        edges.push({ sourceId: s1.id, targetId: lb.id });
        edges.push({ sourceId: s1.id, targetId: amp.id });
        edges.push({ sourceId: s2.id, targetId: w1.id });
        edges.push({ sourceId: s2.id, targetId: w2.id });
        edges.push({ sourceId: s2.id, targetId: w3.id });
        edges.push({ sourceId: s2.id, targetId: db.id });
        edges.push({ sourceId: lb.id, targetId: sv.id });
        edges.push({ sourceId: fw.id, targetId: ap.id });
        drawTopology();
    }

    // ----- bind UI -----
    document.getElementById('clearAllBtn').addEventListener('click', clearAll);
    document.getElementById('exportJsonBtn').addEventListener('click', exportData);
    document.getElementById('importJsonBtn').addEventListener('click', importData);
    document.getElementById('exportSvgBtn').addEventListener('click', exportSvg);
    document.getElementById('exportPngBtn').addEventListener('click', exportPng);
    document.getElementById('deleteBtn').addEventListener('click', deleteSelected);
    document.getElementById('duplicateBtn').addEventListener('click', duplicateSelected);
    document.getElementById('applyPropsBtn').addEventListener('click', applyProperties);
    document.getElementById('helpBtn').addEventListener('click', () => alert('Click a node to select, then click another to connect.\nShift+click to edit properties.\nDrag devices from the sidebar.'));

    document.getElementById('connectBtn').addEventListener('click', function() {
        if (selectedNodeId !== null) {
            selectedNodeId = null;
            document.getElementById('connectionHint').innerHTML = `<i class="fas fa-arrow-pointer"></i> Click node → drag to connect`;
            updatePropertiesPanel(null);
            drawTopology();
        } else {
            document.getElementById('connectionHint').innerHTML = `<i class="fas fa-link"></i> Click a node to start connection`;
        }
    });

    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    canvas.addEventListener('dblclick', function(e) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const mx = (e.clientX - rect.left) * scaleX;
        const my = (e.clientY - rect.top) * scaleY;
        addNode('workstation', mx, my, 'WS-' + (nodes.filter(n => n.type === 'workstation').length + 1));
    });

    setupPalette();
    initSample();
})();
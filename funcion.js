// Estado inicial cargado desde localStorage
let estado = JSON.parse(localStorage.getItem('finzy_data')) || {
    movimientos: [],
    meta: {
        nombre: '',
        objetivo: 0,
        ahorrado: 0
    }
};

const guardarEstado = () => {
    localStorage.setItem('finzy_data', JSON.stringify(estado));
    actualizarUI();
};

const formatoMoneda = (num) => {
    return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN'
    }).format(num);
};


const navItems = document.querySelectorAll('.nav-item');
const vistas = document.querySelectorAll('.vista');

navItems.forEach(btn => {
    btn.addEventListener('click', () => {
        navItems.forEach(b => b.classList.remove('activo'));
        btn.classList.add('activo');

        const targetId = btn.getAttribute('data-target');
        vistas.forEach(v => {
            v.hidden = v.id !== targetId;
        });
    });
});


const modal = document.getElementById('modal_movimiento');
const formMovimiento = document.getElementById('form_movimiento');
const movTipo = document.getElementById('mov_tipo');
const modalTitulo = document.getElementById('modal_titulo');

document.getElementById('btn_open_ingreso').addEventListener('click', () => {
    movTipo.value = 'ingreso';
    modalTitulo.textContent = 'Registrar Ingreso';
    modal.hidden = false;
});

document.getElementById('btn_open_gasto').addEventListener('click', () => {
    movTipo.value = 'gasto';
    modalTitulo.textContent = 'Registrar Gasto';
    modal.hidden = false;
});

document.getElementById('btn_cerrar_modal').addEventListener('click', () => {
    modal.hidden = true;
    formMovimiento.reset();
});

formMovimiento.addEventListener('submit', (e) => {
    e.preventDefault();
    const nuevoMov = {
        id: Date.now(),
        tipo: movTipo.value,
        concepto: document.getElementById('mov_concepto').value.trim(),
        categoria: document.getElementById('mov_categoria').value,
        monto: parseFloat(document.getElementById('mov_monto').value),
        fecha: new Date().toLocaleDateString('es-MX')
    };

    estado.movimientos.unshift(nuevoMov);
    guardarEstado();
    formMovimiento.reset();
    modal.hidden = true;
});


document.getElementById('btn_crear_meta').addEventListener('click', () => {
    const nombre = document.getElementById('meta_nombre').value.trim();
    const objetivo = parseFloat(document.getElementById('cantidad_objetivo').value);

    if (!nombre || isNaN(objetivo) || objetivo <= 0) {
        alert('Ingresa un nombre válido y un monto mayor a 0.');
        return;
    }

    estado.meta = { nombre, objetivo, ahorrado: 0 };
    document.getElementById('meta_nombre').value = '';
    document.getElementById('cantidad_objetivo').value = '';
    guardarEstado();
});

document.getElementById('btn_abonar_meta').addEventListener('click', () => {
    if (estado.meta.objetivo <= 0) {
        alert('Primero define una meta de ahorro.');
        return;
    }

    const abono = parseFloat(document.getElementById('abono_monto').value);
    if (isNaN(abono) || abono <= 0) {
        alert('Ingresa un monto válido para abonar.');
        return;
    }

    estado.meta.ahorrado += abono;
    document.getElementById('abono_monto').value = '';
    guardarEstado();
});

const simuladorRango = document.getElementById('simulador_rango');
const actualizarSimulador = () => {
    const ahorroSemanal = parseInt(simuladorRango.value);
    document.getElementById('simulador_semanal').textContent = formatoMoneda(ahorroSemanal);

    const restante = estado.meta.objetivo - estado.meta.ahorrado;
    const textoTiempo = document.getElementById('simulador_tiempo');

    if (estado.meta.objetivo <= 0) {
        textoTiempo.textContent = 'Define una meta arriba para calcular';
    } else if (restante <= 0) {
        textoTiempo.textContent = '¡Ya alcanzaste tu meta!';
    } else {
        const semanas = Math.ceil(restante / ahorroSemanal);
        textoTiempo.textContent = `La alcanzarías en ${semanas} semana(s)`;
    }
};
simuladorRango.addEventListener('input', actualizarSimulador);


let filtroActual = 'todos';
document.querySelectorAll('.btn-filtro').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.btn-filtro').forEach(b => b.classList.remove('activo'));
        btn.classList.add('activo');
        filtroActual = btn.getAttribute('data-filtro');
        renderizarHistorial();
    });
});

const renderizarHistorial = () => {
    const lista = document.getElementById('lista_movimientos');
    lista.innerHTML = '';

    const filtrados = estado.movimientos.filter(m =>
        filtroActual === 'todos' ? true : m.tipo === filtroActual
    );

    if (filtrados.length === 0) {
        lista.innerHTML = '<li class="item-movimiento"><span style="color:#6b7280">No hay movimientos registrados.</span></li>';
        return;
    }

    filtrados.forEach(m => {
        const li = document.createElement('li');
        li.className = 'item-movimiento';
        const signo = m.tipo === 'ingreso' ? '+' : '-';
        li.innerHTML = `
            <div class="mov-info">
                <strong>${m.concepto}</strong>
                <span>${m.categoria} • ${m.fecha}</span>
            </div>
            <span class="mov-monto ${m.tipo}">${signo}${formatoMoneda(m.monto)}</span>
        `;
        lista.appendChild(li);
    });
};


document.getElementById('btn_exportar_csv').addEventListener('click', () => {
    if (estado.movimientos.length === 0) return alert('No hay datos para exportar.');
    let csv = 'Fecha,Tipo,Concepto,Categoria,Monto\n';
    estado.movimientos.forEach(m => {
        csv += `"${m.fecha}","${m.tipo}","${m.concepto}","${m.categoria}",${m.monto}\n`;
    });
    descargarArchivo(csv, 'finzy_reporte.csv', 'text/csv');
});

document.getElementById('btn_exportar_json').addEventListener('click', () => {
    descargarArchivo(JSON.stringify(estado, null, 2), 'finzy_respaldo.json', 'application/json');
});

document.getElementById('input_importar_json').addEventListener('change', (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = (ev) => {
        try {
            const datos = JSON.parse(ev.target.result);
            if (datos.movimientos && datos.meta) {
                estado = datos;
                guardarEstado();
                alert('Respaldo restaurado correctamente.');
            }
        } catch {
            alert('El archivo JSON no es válido.');
        }
    };
    lector.readAsText(archivo);
});

document.getElementById('btn_borrar_todo').addEventListener('click', () => {
    if (confirm('¿Seguro que deseas borrar todos tus registros de Finzy?')) {
        estado = { movimientos: [], meta: { nombre: '', objetivo: 0, ahorrado: 0 } };
        guardarEstado();
    }
});

const descargarArchivo = (contenido, nombre, tipo) => {
    const blob = new Blob([contenido], { type: tipo });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    a.click();
    URL.revokeObjectURL(url);
};


const actualizarUI = () => {
    const ingresos = estado.movimientos
        .filter(m => m.tipo === 'ingreso')
        .reduce((acc, m) => acc + m.monto, 0);

    const gastos = estado.movimientos
        .filter(m => m.tipo === 'gasto')
        .reduce((acc, m) => acc + m.monto, 0);

    const balance = ingresos - gastos;

    document.getElementById('balance_total').textContent = formatoMoneda(balance);
    document.getElementById('total_ingresos').textContent = formatoMoneda(ingresos);
    document.getElementById('total_gastos').textContent = formatoMoneda(gastos);


    const pct = estado.meta.objetivo > 0
        ? Math.min(100, Math.round((estado.meta.ahorrado / estado.meta.objetivo) * 100))
        : 0;

    document.getElementById('dashboard_meta_nombre').textContent = estado.meta.nombre || 'Sin meta definida';
    document.getElementById('dashboard_meta_pct').textContent = `${pct}%`;
    document.getElementById('dashboard_progress').value = pct;

    document.getElementById('meta_titulo_actual').textContent = estado.meta.nombre || 'Sin meta activa';
    document.getElementById('meta_porcentaje').textContent = `${pct}%`;
    document.getElementById('meta_barra_progreso').value = pct;
    document.getElementById('meta_montos_detalle').textContent =
        `${formatoMoneda(estado.meta.ahorrado)} ahorrados de ${formatoMoneda(estado.meta.objetivo)}`;

    actualizarSimulador();
    renderizarHistorial();
};


if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
}


actualizarUI();
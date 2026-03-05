// Funció per obtenir l'identificador (compatible amb id i _id per Fase 1 i 2)
function getId(alerta) {
  return alerta._id ? alerta._id.toString() : alerta.id;
}

// Carregar i mostrar les alertes
async function carregarAlertes() {
  try {
    const response = await fetch('/api/alertes');
    const alertes = await response.json();
    renderitzarAlertes(alertes);
  } catch (error) {
    console.error('Error carregant alertes:', error);
    document.getElementById('alertes-container').innerHTML =
      '<p class="error">Error al carregar les alertes. Assegura\'t que el servidor estigui en marxa.</p>';
  }
}

// Renderitzar les alertes a la pàgina
function renderitzarAlertes(alertes) {
  const container = document.getElementById('alertes-container');

  if (!alertes || alertes.length === 0) {
    container.innerHTML = '<p class="empty">No hi ha alertes registrades.</p>';
    return;
  }

  container.innerHTML = alertes.map(alerta => {
    const id = getId(alerta);
    const nivellClass = (alerta.nivell || '').toLowerCase();
    return `
      <article class="alerta-card nivell-${nivellClass}" data-id="${id}">
        <div class="alerta-header">
          <h3>${alerta.tipus || '-'}</h3>
          <span class="badge nivell-${nivellClass}">${alerta.nivell || '-'}</span>
        </div>
        <p class="alerta-area"><strong>Àrea:</strong> ${alerta.area || '-'}</p>
        <p class="alerta-descripcio">${alerta.descripcio || '-'}</p>
        <p class="alerta-activa">${alerta.activa ? 'Activa' : 'Inactiva'}</p>
        <div class="alerta-actions">
          <button class="btn-editar" data-id="${id}">Editar</button>
          <button class="btn-eliminar" data-id="${id}">Eliminar</button>
        </div>
      </article>
    `;
  }).join('');

  // Afegir listeners als botons
  container.querySelectorAll('.btn-eliminar').forEach(btn => {
    btn.addEventListener('click', () => eliminarAlerta(btn.dataset.id));
  });
  container.querySelectorAll('.btn-editar').forEach(btn => {
    btn.addEventListener('click', () => editarAlerta(btn.dataset.id, alertes));
  });
}

// Crear nova alerta
async function crearAlerta(dades) {
  try {
    const response = await fetch('/api/alertes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dades)
    });
    if (response.ok) {
      carregarAlertes();
      document.getElementById('form-alerta').reset();
      document.getElementById('activa').checked = true;
    }
  } catch (error) {
    console.error('Error creant alerta:', error);
  }
}

// Editar alerta existent
async function actualitzarAlerta(id, dades) {
  try {
    const response = await fetch(`/api/alertes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dades)
    });
    if (response.ok) {
      carregarAlertes();
      document.getElementById('form-alerta').reset();
      document.getElementById('alerta-id').value = '';
      document.getElementById('btn-submit').textContent = 'Crear Alerta';
      document.getElementById('btn-cancelar').style.display = 'none';
    }
  } catch (error) {
    console.error('Error actualitzant alerta:', error);
  }
}

// Eliminar alerta
async function eliminarAlerta(id) {
  if (!confirm('Estàs segur que vols eliminar aquesta alerta?')) return;
  try {
    const response = await fetch(`/api/alertes/${id}`, { method: 'DELETE' });
    if (response.ok) {
      carregarAlertes();
    }
  } catch (error) {
    console.error('Error eliminant alerta:', error);
  }
}

// Obrir formulari per editar
function editarAlerta(id, alertes) {
  const alerta = alertes.find(a => getId(a) === id);
  if (!alerta) return;

  document.getElementById('alerta-id').value = id;
  document.getElementById('tipus').value = alerta.tipus || '';
  document.getElementById('nivell').value = alerta.nivell || '';
  document.getElementById('area').value = alerta.area || '';
  document.getElementById('descripcio').value = alerta.descripcio || '';
  document.getElementById('activa').checked = alerta.activa !== false;
  document.getElementById('btn-submit').textContent = 'Guardar Canvis';
  document.getElementById('btn-cancelar').style.display = 'inline-block';
}

// Inicialització
document.addEventListener('DOMContentLoaded', () => {
  carregarAlertes();

  document.getElementById('form-alerta').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('alerta-id').value;
    const dades = {
      tipus: document.getElementById('tipus').value,
      nivell: document.getElementById('nivell').value,
      area: document.getElementById('area').value,
      descripcio: document.getElementById('descripcio').value,
      activa: document.getElementById('activa').checked
    };

    if (id) {
      actualitzarAlerta(id, dades);
    } else {
      crearAlerta(dades);
    }
  });

  document.getElementById('btn-cancelar').addEventListener('click', () => {
    document.getElementById('form-alerta').reset();
    document.getElementById('alerta-id').value = '';
    document.getElementById('btn-submit').textContent = 'Crear Alerta';
    document.getElementById('btn-cancelar').style.display = 'none';
  });
});

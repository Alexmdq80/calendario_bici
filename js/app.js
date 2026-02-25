// Lógica para la aplicación de calendario de ciclismo con Supabase
const SUPABASE_URL = 'https://fejzfofnplmiicrmjhqk.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_eXsYBLRXaH3mltSFVbSf0Q_cgdbZF7v';

const supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

document.addEventListener('DOMContentLoaded', async () => {
    const calendarEl = document.getElementById('calendar');
    const currentMonthEl = document.getElementById('current-month');
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');
    const exportBtn = document.getElementById('export-data');
    const importBtn = document.getElementById('import-data');
    const importFileEl = document.getElementById('import-file');
    
    // Auth elements
    const loginBtn = document.getElementById('login-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const userInfo = document.getElementById('user-info');
    const userEmailSpan = document.getElementById('user-email');

    let currentDate = new Date();
    let dayStates = new Map();
    let currentUser = null;

    // --- Funciones de Supabase ---

    async function checkUser() {
        if (!supabaseClient) return;
        const { data: { user } } = await supabaseClient.auth.getUser();
        currentUser = user;
        updateAuthUI();
        if (currentUser) {
            await loadDayStatesFromCloud();
            renderCalendar();
        }
    }

    function updateAuthUI() {
        if (currentUser) {
            loginBtn.style.display = 'none';
            userInfo.style.display = 'flex';
            userEmailSpan.textContent = currentUser.email;
        } else {
            loginBtn.style.display = 'block';
            userInfo.style.display = 'none';
        }
    }

    async function loadDayStatesFromCloud() {
        if (!currentUser || !supabaseClient) return;
        
        const { data, error } = await supabaseClient
            .from('day_states')
            .select('date, state')
            .eq('user_id', currentUser.id);

        if (error) {
            console.error('Error cargando datos de la nube:', error);
            return;
        }

        // Combinar con los datos locales o reemplazarlos
        if (data) {
            data.forEach(item => {
                dayStates.set(item.date, item.state);
            });
            saveDayStatesLocal(); // Mantener local storage actualizado
        }
    }

    async function saveDayStateToCloud(date, state) {
        if (!currentUser || !supabaseClient) return;

        if (state === '') {
            await supabaseClient
                .from('day_states')
                .delete()
                .eq('user_id', currentUser.id)
                .eq('date', date);
        } else {
            await supabaseClient
                .from('day_states')
                .upsert({ 
                    user_id: currentUser.id, 
                    date: date, 
                    state: state 
                }, { onConflict: 'user_id,date' });
        }
    }

    // --- Lógica del Calendario ---

    function loadDayStatesLocal() {
        const savedDays = localStorage.getItem('dayStates');
        if (savedDays) {
            dayStates = new Map(JSON.parse(savedDays));
        }
    }

    function saveDayStatesLocal() {
        localStorage.setItem('dayStates', JSON.stringify(Array.from(dayStates)));
    }

    function renderCalendar() {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        calendarEl.innerHTML = '';
        currentMonthEl.textContent = `${currentDate.toLocaleString('es-ES', { month: 'long', year: 'numeric' })}`;

        const weekdays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        weekdays.forEach(day => {
            const dayEl = document.createElement('div');
            dayEl.classList.add('weekday');
            dayEl.textContent = day;
            calendarEl.appendChild(dayEl);
        });

        const firstDayOfMonth = new Date(year, month, 1);
        const lastDayOfMonth = new Date(year, month + 1, 0);

        for (let i = 1; i <= lastDayOfMonth.getDate(); i++) {
            const day = new Date(year, month, i);
            const dayString = day.toISOString().split('T')[0];
            const dayEl = document.createElement('div');
            dayEl.classList.add('day');
            dayEl.textContent = i;
            dayEl.dataset.date = dayString;

            const dayState = dayStates.get(dayString);
            if (dayState) {
                dayEl.classList.add(`state-${dayState}`);
            }

            if (i === 1) {
                dayEl.style.gridColumnStart = firstDayOfMonth.getDay() + 1;
            }

            calendarEl.appendChild(dayEl);
        }
    }

    async function handleDayClick(event) {
        if (!event.target.classList.contains('day')) return;

        const date = event.target.dataset.date;
        const currentState = dayStates.get(date) || '';
        const states = ['', 'verde', 'rojo', 'cruz'];
        const currentIndex = states.indexOf(currentState);
        const nextIndex = (currentIndex + 1) % states.length;
        const nextState = states[nextIndex];

        // UI Feedback inmediato
        states.forEach(state => {
            if (state !== '') event.target.classList.remove(`state-${state}`);
        });

        if (nextState === '') {
            dayStates.delete(date);
        } else {
            dayStates.set(date, nextState);
            event.target.classList.add(`state-${nextState}`);
        }

        saveDayStatesLocal();
        await saveDayStateToCloud(date, nextState);
    }

    // --- Event Listeners ---

    prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    calendarEl.addEventListener('click', handleDayClick);

    // Auth Event Listeners
    loginBtn.addEventListener('click', async () => {
        const email = prompt("Introduce tu email:");
        if (!email) return;
        
        // Supabase te enviará un email con un enlace mágico para entrar
        const { error } = await supabaseClient.auth.signInWithOtp({ email });
        if (error) {
            alert("Error al iniciar sesión: " + error.message);
        } else {
            alert("Revisa tu email para el enlace de acceso.");
        }
    });

    logoutBtn.addEventListener('click', async () => {
        await supabaseClient.auth.signOut();
        currentUser = null;
        updateAuthUI();
        // Opcional: limpiar datos locales al cerrar sesión
        // dayStates.clear();
        // saveDayStatesLocal();
        renderCalendar();
    });

    // Import/Export (se mantienen como fallback offline)
    exportBtn.addEventListener('click', () => {
        const data = JSON.stringify(Array.from(dayStates));
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'bike-calendar-data.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    importBtn.addEventListener('click', () => importFileEl.click());

    importFileEl.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                dayStates = new Map(importedData);
                saveDayStatesLocal();
                // Si está logueado, podríamos subir todo el mapa a la nube aquí
                renderCalendar();
                alert('Datos importados con éxito localmente.');
            } catch (error) {
                alert(`Error al importar: ${error.message}`);
            }
        };
        reader.readAsText(file);
        importFileEl.value = '';
    });

    // Carga inicial
    loadDayStatesLocal();
    renderCalendar();
    checkUser();
});

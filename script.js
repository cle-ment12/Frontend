// CONFIGURACIÓN GLOBAL
const API_URL = "https://spiritual-translated-neighborhood-sort.trycloudflare.com/api"
let currentUser = null
let currentType = null
let editingItem = null
let currentActiveTab = "tasks"

// Variables para almacenar datos originales para búsqueda
let allTasks = []
let allSchedules = []
let allReminders = []
let allCompleted = []
let currentCompletedFilter = "all"

// Función para traducir prioridades
function getPriorityText(priority) {
  const priorities = {
    low: "Baja",
    medium: "Media",
    high: "Alta",
  }
  return priorities[priority] || "Media"
}

console.log("🚀 SCRIPT INICIADO")

// ===== FUNCIONES DE AUTENTICACIÓN =====
function showLogin() {
  document.getElementById("loginForm").classList.remove("hidden")
  document.getElementById("registerForm").classList.add("hidden")
  document.querySelectorAll(".auth-box .tab")[0].classList.add("active")
  document.querySelectorAll(".auth-box .tab")[1].classList.remove("active")
}

function showRegister() {
  document.getElementById("loginForm").classList.add("hidden")
  document.getElementById("registerForm").classList.remove("hidden")
  document.querySelectorAll(".auth-box .tab")[0].classList.remove("active")
  document.querySelectorAll(".auth-box .tab")[1].classList.add("active")
}

// Event listeners para formularios
document.addEventListener("DOMContentLoaded", () => {
  console.log("📄 DOM CARGADO")

  // Login form
  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault()
    console.log("🔐 Intentando login...")

    const email = document.getElementById("loginEmail").value
    const password = document.getElementById("loginPassword").value

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()
      console.log("📥 Respuesta login:", data)

      if (response.ok) {
        currentUser = data.user
        console.log("✅ Login exitoso:", currentUser)
        showDashboard()
      } else {
        alert(data.error)
      }
    } catch (error) {
      console.error("❌ Error login:", error)
      alert("Error de conexión")
    }
  })

  // Register form
  document.getElementById("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault()
    console.log("📝 Intentando registro...")

    const name = document.getElementById("regName").value
    const studentId = document.getElementById("regStudentId").value
    const email = document.getElementById("regEmail").value
    const password = document.getElementById("regPassword").value

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, studentId, email, password }),
      })

      const data = await response.json()
      console.log("📥 Respuesta registro:", data)

      if (response.ok) {
        alert("Usuario registrado exitosamente")
        showLogin()
      } else {
        alert(data.error)
      }
    } catch (error) {
      console.error("❌ Error registro:", error)
      alert("Error de conexión")
    }
  })

  // Modal form
  document.getElementById("modalForm").addEventListener("submit", async (e) => {
    e.preventDefault()
    console.log("💾 Guardando elemento...")

    const formData = {
      title: document.getElementById("title").value,
      description: document.getElementById("description").value,
    }

    if (currentType === "task") {
      formData.priority = document.getElementById("priority").value
      formData.dueDate = document.getElementById("dueDate").value
    } else if (currentType === "schedule") {
      formData.subject = document.getElementById("subject").value
      formData.day = document.getElementById("day").value
      formData.startTime = document.getElementById("startTime").value
      formData.endTime = document.getElementById("endTime").value
    } else if (currentType === "reminder") {
      formData.reminderType = document.getElementById("reminderType").value
      formData.dateTime = document.getElementById("dateTime").value
    }

    console.log("📤 Datos a enviar:", formData)

    try {
      let url, method
      if (editingItem) {
        // ✅ CAMBIO: usar title en lugar de _id
        url = `${API_URL}/tasks/${currentType}s/title/${encodeURIComponent(editingItem.title)}`
        method = "PUT"
        console.log("✏️ Editando elemento por título:", editingItem.title)
      } else {
        url = `${API_URL}/tasks/${currentType}s`
        method = "POST"
        console.log("➕ Creando nuevo elemento")
      }

      console.log("🌐 Enviando a:", url, method)

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "user-id": currentUser.id,
        },
        body: JSON.stringify(formData),
      })

      console.log("📥 Respuesta guardar:", response.status)

      if (response.ok) {
        console.log("✅ Guardado exitoso")
        closeModal()
        // Recargar datos inmediatamente
        setTimeout(() => {
          if (currentActiveTab === "tasks") loadTasks()
          else if (currentActiveTab === "schedules") loadSchedules()
          else if (currentActiveTab === "reminders") loadReminders()
          else if (currentActiveTab === "completed") loadCompleted()
        }, 200)
      } else {
        const errorData = await response.json()
        throw new Error(`Error ${response.status}: ${errorData.mensaje || "Error desconocido"}`)
      }
    } catch (error) {
      console.error("❌ Error guardar:", error)
      alert("Error al guardar: " + error.message)
    }
  })
})

function showDashboard() {
  console.log("🏠 Mostrando dashboard")
  document.getElementById("auth").classList.add("hidden")
  document.getElementById("dashboard").classList.remove("hidden")
  document.getElementById("userName").textContent = currentUser.name
  currentActiveTab = "tasks"

  // Cargar tareas inmediatamente
  setTimeout(() => {
    console.log("⏰ Cargando tareas después de mostrar dashboard")
    loadTasks()
  }, 300)
}

function logout() {
  console.log("👋 Cerrando sesión")
  currentUser = null
  document.getElementById("auth").classList.remove("hidden")
  document.getElementById("dashboard").classList.add("hidden")
}

// ===== FUNCIONES DE NAVEGACIÓN =====
function showTab(tabName) {
  console.log("📑 Cambiando a tab:", tabName)

  document.querySelectorAll(".tab-content").forEach((tab) => tab.classList.add("hidden"))
  document.querySelectorAll("nav .tab").forEach((tab) => tab.classList.remove("active"))

  document.getElementById(tabName + "Tab").classList.remove("hidden")
  event.target.classList.add("active")

  currentActiveTab = tabName

  if (tabName === "tasks") loadTasks()
  else if (tabName === "schedules") loadSchedules()
  else if (tabName === "reminders") loadReminders()
  else if (tabName === "completed") loadCompleted()
}

// ===== FUNCIONES DE CARGA DE DATOS =====
async function loadTasks() {
  console.log("📝 === CARGANDO TAREAS ===")

  const container = document.getElementById("tasksList")
  if (!container) {
    console.error("❌ Container tasksList no encontrado")
    return
  }

  container.innerHTML = `<div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; text-align: center;"><strong>🔄 Cargando tareas...</strong></div>`

  try {
    const response = await fetch(`${API_URL}/tasks/tasks`, {
      headers: { "user-id": currentUser.id },
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()
    console.log("📊 Datos tareas:", data)

    // Manejar ambos casos: { tasks: [] } o array directo
    const tasksArray = Array.isArray(data) ? data : data.tasks || []

    // Filtrar solo tareas no completadas
    const pendingTasks = tasksArray.filter((task) => !task.completed)
    allTasks = pendingTasks

    console.log(`📊 Total tareas: ${tasksArray.length}, Pendientes: ${pendingTasks.length}`)
    renderTasks(pendingTasks)
  } catch (error) {
    console.error("❌ Error cargando tareas:", error)
    container.innerHTML = `<div style="background: #f8d7da; border: 2px solid #dc3545; padding: 20px; border-radius: 8px;"><h3 style="color: #721c24;">❌ Error al cargar tareas</h3><p style="color: #721c24;">${error.message}</p><button onclick="loadTasks()" style="background: #007bff; color: white; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; margin-top: 15px;">🔄 Reintentar</button></div>`
  }
}

async function loadSchedules() {
  console.log("📅 === CARGANDO HORARIOS ===")
  const container = document.getElementById("schedulesList")
  container.innerHTML = "<div style='padding: 20px; text-align: center;'>🔄 Cargando horarios...</div>"

  try {
    const response = await fetch(`${API_URL}/tasks/schedules`, {
      headers: { "user-id": currentUser.id },
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()
    console.log("📅 Datos horarios:", data)

    // Manejar ambos casos: { schedules: [] } o array directo
    const schedulesArray = Array.isArray(data) ? data : data.schedules || []

    // Filtrar solo horarios no completados
    const pendingSchedules = schedulesArray.filter((schedule) => !schedule.completed)
    allSchedules = pendingSchedules

    console.log(`📊 Total horarios: ${schedulesArray.length}, Pendientes: ${pendingSchedules.length}`)
    renderSchedules(pendingSchedules)
  } catch (error) {
    console.error("❌ Error cargando horarios:", error)
    container.innerHTML = `<div style='padding: 20px; color: red;'>❌ Error: ${error.message}</div>`
  }
}

async function loadReminders() {
  console.log("🔔 === CARGANDO RECORDATORIOS ===")
  const container = document.getElementById("remindersList")
  container.innerHTML = "<div style='padding: 20px; text-align: center;'>🔄 Cargando recordatorios...</div>"

  try {
    const response = await fetch(`${API_URL}/tasks/reminders`, {
      headers: { "user-id": currentUser.id },
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const data = await response.json()
    console.log("🔔 Datos recordatorios:", data)

    // Manejar ambos casos: { reminders: [] } o array directo
    const remindersArray = Array.isArray(data) ? data : data.reminders || []

    // Filtrar solo recordatorios no completados
    const pendingReminders = remindersArray.filter((reminder) => !reminder.completed)
    allReminders = pendingReminders

    console.log(`📊 Total recordatorios: ${remindersArray.length}, Pendientes: ${pendingReminders.length}`)
    renderReminders(pendingReminders)
  } catch (error) {
    console.error("❌ Error cargando recordatorios:", error)
    container.innerHTML = `<div style='padding: 20px; color: red;'>❌ Error: ${error.message}</div>`
  }
}

// ✅ NUEVA FUNCIÓN: Cargar elementos completados
async function loadCompleted() {
  console.log("✅ === CARGANDO ACTIVIDADES COMPLETADAS ===")
  const container = document.getElementById("completedList")
  container.innerHTML = "<div style='padding: 20px; text-align: center;'>🔄 Cargando actividades completadas...</div>"

  try {
    // Cargar todas las actividades completadas
    const [tasksResponse, schedulesResponse, remindersResponse] = await Promise.all([
      fetch(`${API_URL}/tasks/tasks`, { headers: { "user-id": currentUser.id } }),
      fetch(`${API_URL}/tasks/schedules`, { headers: { "user-id": currentUser.id } }),
      fetch(`${API_URL}/tasks/reminders`, { headers: { "user-id": currentUser.id } }),
    ])

    const tasksData = await tasksResponse.json()
    const schedulesData = await schedulesResponse.json()
    const remindersData = await remindersResponse.json()

    // Extraer arrays y filtrar completadas
    const allTasksData = Array.isArray(tasksData) ? tasksData : tasksData.tasks || []
    const allSchedulesData = Array.isArray(schedulesData) ? schedulesData : schedulesData.schedules || []
    const allRemindersData = Array.isArray(remindersData) ? remindersData : remindersData.reminders || []

    const completedTasks = allTasksData.filter((task) => task.completed).map((task) => ({ ...task, type: "task" }))
    const completedSchedules = allSchedulesData
      .filter((schedule) => schedule.completed)
      .map((schedule) => ({ ...schedule, type: "schedule" }))
    const completedReminders = allRemindersData
      .filter((reminder) => reminder.completed)
      .map((reminder) => ({ ...reminder, type: "reminder" }))

    // Combinar y ordenar por fecha de actualización
    allCompleted = [...completedTasks, ...completedSchedules, ...completedReminders].sort(
      (a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt),
    )

    console.log(
      `📊 Completadas - Tareas: ${completedTasks.length}, Horarios: ${completedSchedules.length}, Recordatorios: ${completedReminders.length}`,
    )

    renderCompleted(allCompleted)
    updateCompletedStats()
  } catch (error) {
    console.error("❌ Error cargando completadas:", error)
    container.innerHTML = `<div style='padding: 20px; color: red;'>❌ Error: ${error.message}</div>`
  }
}

// ✅ NUEVA FUNCIÓN: Actualizar estadísticas
function updateCompletedStats() {
  const count = allCompleted.length
  const countElement = document.getElementById("completedCount")
  if (countElement) {
    countElement.textContent = `${count} elemento${count !== 1 ? "s" : ""}`
  }
}

// ===== FUNCIONES DE MODAL =====
function showModal(type) {
  console.log("📝 Abriendo modal para:", type)
  currentType = type
  editingItem = null

  document.getElementById("modal").classList.remove("hidden")
  document.getElementById("modalTitle").textContent =
    `Nueva ${type === "task" ? "Tarea" : type === "schedule" ? "Horario" : "Recordatorio"}`

  document.getElementById("taskFields").classList.toggle("hidden", type !== "task")
  document.getElementById("scheduleFields").classList.toggle("hidden", type !== "schedule")
  document.getElementById("reminderFields").classList.toggle("hidden", type !== "reminder")

  document.getElementById("modalForm").reset()

  // Modificar las opciones de prioridad en el modal
  document.getElementById("priority").innerHTML = `
    <option value="low">🟢 Baja</option>
    <option value="medium" selected>🟡 Media</option>
    <option value="high">🔴 Alta</option>
  `
}

function closeModal() {
  console.log("❌ Cerrando modal")
  document.getElementById("modal").classList.add("hidden")
  currentType = null
  editingItem = null
}

// ===== FUNCIONES DE ACCIÓN PARA TAREAS =====
// ✅ CAMBIO: usar title en lugar de _id
async function editTask(title) {
  console.log("✏️ Editar tarea por título:", title)

  try {
    // Buscar en datos locales primero
    const task = allTasks.find((t) => t.title === title)

    if (!task) {
      throw new Error("No se encontró la tarea")
    }

    // Configurar modal para edición
    currentType = "task"
    editingItem = task

    document.getElementById("modal").classList.remove("hidden")
    document.getElementById("modalTitle").textContent = "Editar Tarea"

    // Mostrar campos de tarea
    document.getElementById("taskFields").classList.remove("hidden")
    document.getElementById("scheduleFields").classList.add("hidden")
    document.getElementById("reminderFields").classList.add("hidden")

    // Llenar formulario con datos existentes
    document.getElementById("title").value = task.title || ""
    document.getElementById("description").value = task.description || ""
    document.getElementById("priority").value = task.priority || "medium"
    document.getElementById("dueDate").value = task.dueDate ? task.dueDate.split("T")[0] : ""

    console.log("✅ Modal de edición configurado")
  } catch (error) {
    console.error("❌ Error cargando tarea para editar:", error)
    alert("Error al cargar datos de la tarea: " + error.message)
  }
}

// ✅ CAMBIO: usar title en lugar de _id
async function deleteTask(title) {
  console.log("🗑️ Eliminar tarea por título:", title)
  if (!confirm("¿Estás seguro de eliminar esta tarea?")) return

  try {
    const response = await fetch(`${API_URL}/tasks/tasks/title/${encodeURIComponent(title)}`, {
      method: "DELETE",
      headers: { "user-id": currentUser.id },
    })

    console.log("📥 Respuesta eliminar:", response.status)

    if (response.ok) {
      console.log("✅ Tarea eliminada")
      loadTasks() // Recargar lista
      if (currentActiveTab === "completed") loadCompleted()
    } else {
      const errorData = await response.json()
      throw new Error(`Error ${response.status}: ${errorData.mensaje || "Error desconocido"}`)
    }
  } catch (error) {
    console.error("❌ Error eliminando tarea:", error)
    alert("Error al eliminar tarea: " + error.message)
  }
}

// ✅ CAMBIO: usar title en lugar de _id
async function completeTask(title) {
  console.log("✅ Completar tarea por título:", title)
  if (!confirm("¿Seguro que quieres completar esta tarea?")) return

  try {
    const response = await fetch(`${API_URL}/tasks/tasks/title/${encodeURIComponent(title)}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "user-id": currentUser.id,
      },
      body: JSON.stringify({ completed: true }),
    })

    console.log("📥 Respuesta completar:", response.status)

    if (response.ok) {
      console.log("✅ Tarea completada")
      alert("¡Tarea completada exitosamente!")
      loadTasks() // Recargar lista
    } else {
      const errorData = await response.json()
      throw new Error(`Error ${response.status}: ${errorData.mensaje || "Error desconocido"}`)
    }
  } catch (error) {
    console.error("❌ Error completando tarea:", error)
    alert("Error al completar tarea: " + error.message)
  }
}

// ===== FUNCIONES DE ACCIÓN PARA HORARIOS =====
// ✅ CAMBIO: usar title en lugar de _id
async function editSchedule(title) {
  console.log("✏️ Editar horario por título:", title)

  try {
    const schedule = allSchedules.find((s) => s.title === title)

    if (!schedule) {
      throw new Error("No se encontró el horario")
    }

    currentType = "schedule"
    editingItem = schedule

    document.getElementById("modal").classList.remove("hidden")
    document.getElementById("modalTitle").textContent = "Editar Horario"

    document.getElementById("taskFields").classList.add("hidden")
    document.getElementById("scheduleFields").classList.remove("hidden")
    document.getElementById("reminderFields").classList.add("hidden")

    document.getElementById("title").value = schedule.title || ""
    document.getElementById("description").value = schedule.description || ""
    document.getElementById("subject").value = schedule.subject || ""
    document.getElementById("day").value = schedule.day || ""
    document.getElementById("startTime").value = schedule.startTime || ""
    document.getElementById("endTime").value = schedule.endTime || ""
  } catch (error) {
    console.error("❌ Error cargando horario para editar:", error)
    alert("Error al cargar datos del horario: " + error.message)
  }
}

// ✅ CAMBIO: usar title en lugar de _id
async function deleteSchedule(title) {
  console.log("🗑️ Eliminar horario por título:", title)
  if (!confirm("¿Estás seguro de eliminar este horario?")) return

  try {
    const response = await fetch(`${API_URL}/tasks/schedules/title/${encodeURIComponent(title)}`, {
      method: "DELETE",
      headers: { "user-id": currentUser.id },
    })

    if (response.ok) {
      console.log("✅ Horario eliminado")
      loadSchedules()
      if (currentActiveTab === "completed") loadCompleted()
    } else {
      const errorData = await response.json()
      throw new Error(`Error ${response.status}: ${errorData.mensaje || "Error desconocido"}`)
    }
  } catch (error) {
    console.error("❌ Error eliminando horario:", error)
    alert("Error al eliminar horario: " + error.message)
  }
}

// ✅ CAMBIO: usar title en lugar de _id
async function completeSchedule(title) {
  console.log("✅ Completar horario por título:", title)
  if (!confirm("¿Seguro que quieres completar este horario?")) return

  try {
    const response = await fetch(`${API_URL}/tasks/schedules/title/${encodeURIComponent(title)}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "user-id": currentUser.id,
      },
      body: JSON.stringify({ completed: true }),
    })

    if (response.ok) {
      console.log("✅ Horario completado")
      alert("¡Horario completado exitosamente!")
      loadSchedules()
    } else {
      const errorData = await response.json()
      throw new Error(`Error ${response.status}: ${errorData.mensaje || "Error desconocido"}`)
    }
  } catch (error) {
    console.error("❌ Error completando horario:", error)
    alert("Error al completar horario: " + error.message)
  }
}

// ===== FUNCIONES DE ACCIÓN PARA RECORDATORIOS =====
// ✅ CAMBIO: usar title en lugar de _id
async function editReminder(title) {
  console.log("✏️ Editar recordatorio por título:", title)

  try {
    const reminder = allReminders.find((r) => r.title === title)

    if (!reminder) {
      throw new Error("No se encontró el recordatorio")
    }

    currentType = "reminder"
    editingItem = reminder

    document.getElementById("modal").classList.remove("hidden")
    document.getElementById("modalTitle").textContent = "Editar Recordatorio"

    document.getElementById("taskFields").classList.add("hidden")
    document.getElementById("scheduleFields").classList.add("hidden")
    document.getElementById("reminderFields").classList.remove("hidden")

    document.getElementById("title").value = reminder.title || ""
    document.getElementById("description").value = reminder.description || ""
    document.getElementById("reminderType").value = reminder.reminderType || "other"
    document.getElementById("dateTime").value = reminder.dateTime ? reminder.dateTime.slice(0, 16) : ""
  } catch (error) {
    console.error("❌ Error cargando recordatorio para editar:", error)
    alert("Error al cargar datos del recordatorio: " + error.message)
  }
}

// ✅ CAMBIO: usar title en lugar de _id
async function deleteReminder(title) {
  console.log("🗑️ Eliminar recordatorio por título:", title)
  if (!confirm("¿Estás seguro de eliminar este recordatorio?")) return

  try {
    const response = await fetch(`${API_URL}/tasks/reminders/title/${encodeURIComponent(title)}`, {
      method: "DELETE",
      headers: { "user-id": currentUser.id },
    })

    if (response.ok) {
      console.log("✅ Recordatorio eliminado")
      loadReminders()
      if (currentActiveTab === "completed") loadCompleted()
    } else {
      const errorData = await response.json()
      throw new Error(`Error ${response.status}: ${errorData.mensaje || "Error desconocido"}`)
    }
  } catch (error) {
    console.error("❌ Error eliminando recordatorio:", error)
    alert("Error al eliminar recordatorio: " + error.message)
  }
}

// ✅ CAMBIO: usar title en lugar de _id
async function completeReminder(title) {
  console.log("✅ Completar recordatorio por título:", title)
  if (!confirm("¿Seguro que quieres completar este recordatorio?")) return

  try {
    const response = await fetch(`${API_URL}/tasks/reminders/title/${encodeURIComponent(title)}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "user-id": currentUser.id,
      },
      body: JSON.stringify({ completed: true }),
    })

    if (response.ok) {
      console.log("✅ Recordatorio completado")
      alert("¡Recordatorio completado exitosamente!")
      loadReminders()
    } else {
      const errorData = await response.json()
      throw new Error(`Error ${response.status}: ${errorData.mensaje || "Error desconocido"}`)
    }
  } catch (error) {
    console.error("❌ Error completando recordatorio:", error)
    alert("Error al completar recordatorio: " + error.message)
  }
}

// ✅ NUEVA FUNCIÓN: Reactivar elemento completado
async function reactivateItem(type, title) {
  console.log("🔄 Reactivar elemento:", type, title)
  if (!confirm("¿Quieres reactivar este elemento?")) return

  try {
    const response = await fetch(`${API_URL}/tasks/${type}s/title/${encodeURIComponent(title)}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "user-id": currentUser.id,
      },
      body: JSON.stringify({ completed: false }),
    })

    if (response.ok) {
      console.log("✅ Elemento reactivado")
      alert("¡Elemento reactivado exitosamente!")

      // Recargar datos
      if (type === "task") loadTasks()
      else if (type === "schedule") loadSchedules()
      else if (type === "reminder") loadReminders()

      loadCompleted()
    } else {
      const errorData = await response.json()
      throw new Error(`Error ${response.status}: ${errorData.mensaje || "Error desconocido"}`)
    }
  } catch (error) {
    console.error("❌ Error reactivando elemento:", error)
    alert("Error al reactivar elemento: " + error.message)
  }
}

// ===== FUNCIONES DE BÚSQUEDA =====
function filterTasks() {
  const searchTerm = document.getElementById("taskSearch").value.toLowerCase()
  console.log("🔍 Buscando tareas:", searchTerm)

  if (!searchTerm.trim()) {
    renderTasks(allTasks)
    return
  }

  const filteredTasks = allTasks.filter((task) => {
    return (
      (task.title && task.title.toLowerCase().includes(searchTerm)) ||
      (task.description && task.description.toLowerCase().includes(searchTerm)) ||
      (task.priority && task.priority.toLowerCase().includes(searchTerm)) ||
      (task.dueDate && new Date(task.dueDate).toLocaleDateString().includes(searchTerm))
    )
  })

  console.log(`📊 Encontradas ${filteredTasks.length} tareas de ${allTasks.length}`)
  renderTasks(filteredTasks)
}

function filterSchedules() {
  const searchTerm = document.getElementById("scheduleSearch").value.toLowerCase()
  console.log("🔍 Buscando horarios:", searchTerm)

  if (!searchTerm.trim()) {
    renderSchedules(allSchedules)
    return
  }

  const filteredSchedules = allSchedules.filter((schedule) => {
    return (
      (schedule.title && schedule.title.toLowerCase().includes(searchTerm)) ||
      (schedule.description && schedule.description.toLowerCase().includes(searchTerm)) ||
      (schedule.subject && schedule.subject.toLowerCase().includes(searchTerm)) ||
      (schedule.day && schedule.day.toLowerCase().includes(searchTerm)) ||
      (schedule.startTime && schedule.startTime.includes(searchTerm)) ||
      (schedule.endTime && schedule.endTime.includes(searchTerm))
    )
  })

  console.log(`📊 Encontrados ${filteredSchedules.length} horarios de ${allSchedules.length}`)
  renderSchedules(filteredSchedules)
}

function filterReminders() {
  const searchTerm = document.getElementById("reminderSearch").value.toLowerCase()
  console.log("🔍 Buscando recordatorios:", searchTerm)

  if (!searchTerm.trim()) {
    renderReminders(allReminders)
    return
  }

  const filteredReminders = allReminders.filter((reminder) => {
    return (
      (reminder.title && reminder.title.toLowerCase().includes(searchTerm)) ||
      (reminder.description && reminder.description.toLowerCase().includes(searchTerm)) ||
      (reminder.reminderType && reminder.reminderType.toLowerCase().includes(searchTerm)) ||
      (reminder.dateTime && new Date(reminder.dateTime).toLocaleString().toLowerCase().includes(searchTerm))
    )
  })

  console.log(`📊 Encontrados ${filteredReminders.length} recordatorios de ${allReminders.length}`)
  renderReminders(filteredReminders)
}

// ✅ NUEVA FUNCIÓN: Filtrar completados
function filterCompleted() {
  const searchTerm = document.getElementById("completedSearch").value.toLowerCase()
  console.log("🔍 Buscando completados:", searchTerm)

  let itemsToSearch = allCompleted

  // Aplicar filtro actual
  if (currentCompletedFilter === "tasks") {
    itemsToSearch = allCompleted.filter((item) => item.type === "task")
  } else if (currentCompletedFilter === "schedules") {
    itemsToSearch = allCompleted.filter((item) => item.type === "schedule")
  } else if (currentCompletedFilter === "reminders") {
    itemsToSearch = allCompleted.filter((item) => item.type === "reminder")
  }

  if (!searchTerm.trim()) {
    renderCompleted(itemsToSearch)
    return
  }

  const filteredItems = itemsToSearch.filter((item) => {
    return (
      (item.title && item.title.toLowerCase().includes(searchTerm)) ||
      (item.description && item.description.toLowerCase().includes(searchTerm)) ||
      (item.priority && item.priority.toLowerCase().includes(searchTerm)) ||
      (item.reminderType && item.reminderType.toLowerCase().includes(searchTerm)) ||
      (item.subject && item.subject.toLowerCase().includes(searchTerm)) ||
      (item.day && item.day.toLowerCase().includes(searchTerm))
    )
  })

  renderCompleted(filteredItems)
}

// ✅ NUEVA FUNCIÓN: Manejar filtros de completados
function handleCompletedFilter(filter) {
  currentCompletedFilter = filter

  // Actualizar botones activos
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.classList.remove("active")
    if (btn.dataset.filter === filter) {
      btn.classList.add("active")
    }
  })

  let filteredItems = allCompleted

  if (filter === "tasks") {
    filteredItems = allCompleted.filter((item) => item.type === "task")
  } else if (filter === "schedules") {
    filteredItems = allCompleted.filter((item) => item.type === "schedule")
  } else if (filter === "reminders") {
    filteredItems = allCompleted.filter((item) => item.type === "reminder")
  }

  renderCompleted(filteredItems)
}

// ===== FUNCIONES DE RENDERIZADO =====
// ✅ CAMBIO: usar title en lugar de _id en botones
function renderTasks(tasksArray) {
  const container = document.getElementById("tasksList")

  if (tasksArray.length > 0) {
    let html = `<div style="background: #d4edda; border: 2px solid #28a745; padding: 15px; border-radius: 8px; margin-bottom: 20px; text-align: center;"><h3 style="color: #155724; margin: 0;">✅ ${tasksArray.length} TAREAS ENCONTRADAS</h3></div>`

    tasksArray.forEach((task) => {
      html += `
        <div style="background: white; border: 3px solid #007bff; border-radius: 10px; padding: 20px; margin: 20px 0; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
          <h3 style="color: #007bff; margin: 0 0 15px 0; font-size: 20px; font-weight: bold;">📝 ${task.title || "Sin título"}</h3>
          <p style="color: #666; margin: 10px 0; line-height: 1.5; font-size: 16px;">${task.description || "Sin descripción"}</p>
          <div style="background: #f8f9fa; padding: 12px; border-radius: 6px; margin: 15px 0;">
            <div style="color: #495057; font-size: 14px; line-height: 1.4;">
              <strong>⚡ Prioridad:</strong> ${getPriorityText(task.priority || "medium")}<br>
              <strong>📅 Fecha:</strong> ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "Sin fecha"}<br>
              <strong>✅ Estado:</strong> ${task.completed ? "Completada" : "Pendiente"}
            </div>
          </div>
          <div style="margin-top: 20px; text-align: center;">
            <button onclick="editTask('${task.title}')" style="background: #ffc107; border: none; padding: 10px 20px; margin: 5px; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 14px;">✏️ Editar</button>
            <button onclick="deleteTask('${task.title}')" style="background: #dc3545; color: white; border: none; padding: 10px 20px; margin: 5px; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 14px;">🗑️ Eliminar</button>
            <button onclick="completeTask('${task.title}')" style="background: #28a745; color: white; border: none; padding: 10px 20px; margin: 5px; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 14px;">✅ Completar</button>
          </div>
        </div>
      `
    })
    container.innerHTML = html
  } else {
    const searchTerm = document.getElementById("taskSearch").value
    if (searchTerm.trim()) {
      container.innerHTML = `<div style="background: #fff3cd; border: 2px solid #ffc107; padding: 30px; border-radius: 10px; text-align: center;"><h3 style="color: #856404; margin: 0 0 10px 0;">🔍 No se encontraron tareas</h3><p style="color: #856404; margin: 0;">No hay tareas que coincidan con "${searchTerm}"</p></div>`
    } else {
      container.innerHTML = `<div style="background: #d1ecf1; border: 2px solid #17a2b8; padding: 30px; border-radius: 10px; text-align: center;"><h3 style="color: #0c5460; margin: 0 0 10px 0;">📝 No hay tareas pendientes</h3><p style="color: #0c5460; margin: 0;">¡Crea tu primera tarea usando el botón "Nueva Tarea"!</p></div>`
    }
  }
}

// ✅ CAMBIO: usar title en lugar de _id en botones
function renderSchedules(schedulesArray) {
  const container = document.getElementById("schedulesList")

  if (schedulesArray.length > 0) {
    let html = `<div style="background: #d4edda; border: 2px solid #28a745; padding: 15px; border-radius: 8px; margin-bottom: 20px; text-align: center;"><h3 style="color: #155724; margin: 0;">✅ ${schedulesArray.length} HORARIOS ENCONTRADOS</h3></div>`

    schedulesArray.forEach((schedule) => {
      html += `
        <div style="background: white; border: 3px solid #17a2b8; border-radius: 10px; padding: 20px; margin: 20px 0; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
          <h3 style="color: #17a2b8; margin: 0 0 15px 0; font-size: 20px; font-weight: bold;">📅 ${schedule.title}</h3>
          <p style="color: #666; margin: 10px 0; line-height: 1.5; font-size: 16px;">${schedule.description || "Sin descripción"}</p>
          <div style="background: #f8f9fa; padding: 12px; border-radius: 6px; margin: 15px 0;">
            <div style="color: #495057; font-size: 14px; line-height: 1.4;">
              <strong>📚 Materia:</strong> ${schedule.subject}<br>
              <strong>📅 Día:</strong> ${schedule.day}<br>
              <strong>⏰ Hora:</strong> ${schedule.startTime} - ${schedule.endTime}
            </div>
          </div>
          <div style="margin-top: 20px; text-align: center;">
            <button onclick="editSchedule('${schedule.title}')" style="background: #ffc107; border: none; padding: 10px 20px; margin: 5px; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 14px;">✏️ Editar</button>
            <button onclick="deleteSchedule('${schedule.title}')" style="background: #dc3545; color: white; border: none; padding: 10px 20px; margin: 5px; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 14px;">🗑️ Eliminar</button>
            <button onclick="completeSchedule('${schedule.title}')" style="background: #28a745; color: white; border: none; padding: 10px 20px; margin: 5px; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 14px;">✅ Completar</button>
          </div>
        </div>
      `
    })
    container.innerHTML = html
  } else {
    const searchTerm = document.getElementById("scheduleSearch").value
    if (searchTerm.trim()) {
      container.innerHTML = `<div style="background: #fff3cd; border: 2px solid #ffc107; padding: 30px; border-radius: 10px; text-align: center;"><h3 style="color: #856404; margin: 0 0 10px 0;">🔍 No se encontraron horarios</h3><p style="color: #856404; margin: 0;">No hay horarios que coincidan con "${searchTerm}"</p></div>`
    } else {
      container.innerHTML =
        "<div style='background: #d1ecf1; border: 2px solid #17a2b8; padding: 30px; border-radius: 10px; text-align: center;'><h3 style='color: #0c5460; margin: 0 0 10px 0;'>📅 No hay horarios programados</h3><p style='color: #0c5460; margin: 0;'>¡Crea tu primer horario!</p></div>"
    }
  }
}

// ✅ CAMBIO: usar title en lugar de _id en botones
function renderReminders(remindersArray) {
  const container = document.getElementById("remindersList")

  if (remindersArray.length > 0) {
    let html = `<div style="background: #d4edda; border: 2px solid #28a745; padding: 15px; border-radius: 8px; margin-bottom: 20px; text-align: center;"><h3 style="color: #155724; margin: 0;">✅ ${remindersArray.length} RECORDATORIOS ENCONTRADOS</h3></div>`

    remindersArray.forEach((reminder) => {
      html += `
        <div style="background: white; border: 3px solid #fd7e14; border-radius: 10px; padding: 20px; margin: 20px 0; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
          <h3 style="color: #fd7e14; margin: 0 0 15px 0; font-size: 20px; font-weight: bold;">🔔 ${reminder.title}</h3>
          <p style="color: #666; margin: 10px 0; line-height: 1.5; font-size: 16px;">${reminder.description || "Sin descripción"}</p>
          <div style="background: #f8f9fa; padding: 12px; border-radius: 6px; margin: 15px 0;">
            <div style="color: #495057; font-size: 14px; line-height: 1.4;">
              <strong>📝 Tipo:</strong> ${reminder.reminderType}<br>
              <strong>📅 Fecha:</strong> ${new Date(reminder.dateTime).toLocaleString()}
            </div>
          </div>
          <div style="margin-top: 20px; text-align: center;">
            <button onclick="editReminder('${reminder.title}')" style="background: #ffc107; border: none; padding: 10px 20px; margin: 5px; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 14px;">✏️ Editar</button>
            <button onclick="deleteReminder('${reminder.title}')" style="background: #dc3545; color: white; border: none; padding: 10px 20px; margin: 5px; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 14px;">🗑️ Eliminar</button>
            <button onclick="completeReminder('${reminder.title}')" style="background: #28a745; color: white; border: none; padding: 10px 20px; margin: 5px; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 14px;">✅ Completar</button>
          </div>
        </div>
      `
    })
    container.innerHTML = html
  } else {
    const searchTerm = document.getElementById("reminderSearch").value
    if (searchTerm.trim()) {
      container.innerHTML = `<div style="background: #fff3cd; border: 2px solid #ffc107; padding: 30px; border-radius: 10px; text-align: center;"><h3 style="color: #856404; margin: 0 0 10px 0;">🔍 No se encontraron recordatorios</h3><p style="color: #856404; margin: 0;">No hay recordatorios que coincidan con "${searchTerm}"</p></div>`
    } else {
      container.innerHTML =
        "<div style='background: #d1ecf1; border: 2px solid #17a2b8; padding: 30px; border-radius: 10px; text-align: center;'><h3 style='color: #0c5460; margin: 0 0 10px 0;'>🔔 No hay recordatorios programados</h3><p style='color: #0c5460; margin: 0;'>¡Crea tu primer recordatorio!</p></div>"
    }
  }
}

// ✅ NUEVA FUNCIÓN: Renderizar elementos completados
function renderCompleted(completedItems) {
  const container = document.getElementById("completedList")
  const totalCompleted = completedItems.length

  if (totalCompleted === 0) {
    container.innerHTML = `
      <div style="background: #d1ecf1; border: 2px solid #17a2b8; padding: 30px; border-radius: 10px; text-align: center;">
        <h3 style="color: #0c5460; margin: 0 0 10px 0;">✅ No hay actividades completadas</h3>
        <p style="color: #0c5460; margin: 0;">Cuando completes tareas, horarios o recordatorios, aparecerán aquí.</p>
      </div>
    `
    return
  }

  let html = `
    <div style="background: #d4edda; border: 2px solid #28a745; padding: 15px; border-radius: 8px; margin-bottom: 20px; text-align: center;">
      <h3 style="color: #155724; margin: 0;">🏆 ${totalCompleted} ACTIVIDADES COMPLETADAS</h3>
    </div>
  `

  completedItems.forEach((item) => {
    const typeColor = item.type === "task" ? "#007bff" : item.type === "schedule" ? "#17a2b8" : "#fd7e14"
    const typeIcon = item.type === "task" ? "📝" : item.type === "schedule" ? "📅" : "🔔"
    const typeName = item.type === "task" ? "Tarea" : item.type === "schedule" ? "Horario" : "Recordatorio"

    html += `
      <div style="background: #f8f9fa; border: 2px solid #28a745; border-radius: 10px; padding: 20px; margin: 20px 0; opacity: 0.9;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 15px;">
          <div>
            <span style="background: ${typeColor}; color: white; padding: 4px 8px; border-radius: 12px; font-size: 12px; font-weight: bold;">${typeIcon} ${typeName}</span>
            <h4 style="color: #28a745; margin: 10px 0 5px 0; text-decoration: line-through; font-size: 18px;">✅ ${item.title}</h4>
          </div>
          <div>
            <button onclick="reactivateItem('${item.type}', '${item.title}')" style="background: #17a2b8; color: white; border: none; padding: 8px 12px; margin: 2px; border-radius: 6px; cursor: pointer; font-size: 12px;" title="Reactivar">🔄</button>
            <button onclick="delete${item.type.charAt(0).toUpperCase() + item.type.slice(1)}('${item.title}')" style="background: #dc3545; color: white; border: none; padding: 8px 12px; margin: 2px; border-radius: 6px; cursor: pointer; font-size: 12px;">🗑️</button>
          </div>
        </div>
        <p style="color: #666; margin: 10px 0; font-size: 14px;">${item.description || "Sin descripción"}</p>
        <div style="background: #e9ecef; padding: 10px; border-radius: 6px; margin: 10px 0;">
          <small style="color: #6c757d; font-size: 12px;">
            ${item.type === "task" ? `Prioridad: ${item.priority || "media"} | Fecha: ${item.dueDate ? new Date(item.dueDate).toLocaleDateString() : "Sin fecha"}` : ""}
            ${item.type === "schedule" ? `Materia: ${item.subject || "N/A"} | ${item.day} ${item.startTime}-${item.endTime}` : ""}
            ${item.type === "reminder" ? `Tipo: ${item.reminderType} | ${new Date(item.dateTime).toLocaleString()}` : ""}
          </small>
        </div>
      </div>
    `
  })

  container.innerHTML = html
}

console.log("✅ SCRIPT CARGADO COMPLETAMENTE")





















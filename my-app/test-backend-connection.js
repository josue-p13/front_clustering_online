// Script de prueba para verificar la conexión Frontend -> Backend
const API_URL = "http://localhost:8000/api/v1";

async function testBackendConnection() {
  console.log("🧪 Iniciando pruebas de conexión Frontend -> Backend\n");
  console.log("=" .repeat(60));

  try {
    // 1. Test Health Check
    console.log("\n1️⃣ Probando Health Check...");
    const healthResponse = await fetch("http://localhost:8000/health");
    
    if (!healthResponse.ok) {
      throw new Error(`Health check falló: ${healthResponse.status}`);
    }
    
    const healthData = await healthResponse.json();
    console.log("✅ Health Check exitoso:", healthData);

    // 2. Test Crear Job
    console.log("\n2️⃣ Probando crear Job...");
    const createJobResponse = await fetch(`${API_URL}/jobs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        extractor: "hog",
        n_clusters: 3,
        auto_delete: false, // No borrar para poder verificar
      }),
    });

    if (!createJobResponse.ok) {
      const error = await createJobResponse.text();
      throw new Error(`Crear job falló: ${createJobResponse.status} - ${error}`);
    }

    const createJobData = await createJobResponse.json();
    console.log("✅ Job creado exitosamente:");
    console.log("   - Job ID:", createJobData.job_id);
    console.log("   - Status:", createJobData.status);

    const jobId = createJobData.job_id;

    // 3. Test Registrar imágenes (usando keys de ejemplo de S3)
    console.log("\n3️⃣ Probando registrar imágenes...");
    const testImageKeys = [
      "Normal_Sperm/image001.bmp",
      "Normal_Sperm/image002.bmp",
      "Abnormal_Sperm/image003.bmp",
    ];

    const registerResponse = await fetch(`${API_URL}/jobs/${jobId}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        keys: testImageKeys,
      }),
    });

    if (!registerResponse.ok) {
      const error = await registerResponse.text();
      throw new Error(`Registrar imágenes falló: ${registerResponse.status} - ${error}`);
    }

    const registerData = await registerResponse.json();
    console.log("✅ Imágenes registradas exitosamente:");
    console.log("   - Count:", registerData.count);

    // 4. Test Obtener resultado (antes de iniciar)
    console.log("\n4️⃣ Probando obtener resultado del Job...");
    const resultResponse = await fetch(`${API_URL}/jobs/${jobId}/result`);

    if (!resultResponse.ok) {
      const error = await resultResponse.text();
      throw new Error(`Obtener resultado falló: ${resultResponse.status} - ${error}`);
    }

    const resultData = await resultResponse.json();
    console.log("✅ Resultado obtenido:");
    console.log("   - Status:", resultData.status);
    console.log("   - Result:", resultData.result);

    // 5. Resumen final
    console.log("\n" + "=".repeat(60));
    console.log("🎉 ¡Todas las pruebas pasaron exitosamente!");
    console.log("\n📊 Resumen:");
    console.log("   ✅ Health Check: OK");
    console.log("   ✅ Crear Job: OK");
    console.log("   ✅ Registrar Imágenes: OK");
    console.log("   ✅ Obtener Resultado: OK");
    console.log("\n🔗 Frontend y Backend están conectados correctamente");
    console.log("=" .repeat(60));

  } catch (error) {
    console.error("\n❌ Error en las pruebas:");
    console.error(error.message);
    console.log("\n💡 Verifica que:");
    console.log("   1. El backend esté corriendo en http://localhost:8000");
    console.log("   2. CORS esté configurado correctamente");
    console.log("   3. Los endpoints estén respondiendo");
    process.exit(1);
  }
}

// Ejecutar las pruebas
testBackendConnection();

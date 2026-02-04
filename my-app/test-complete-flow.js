// Prueba completa: Frontend -> Backend -> S3
const API_URL = "http://localhost:8000/api/v1";

async function testCompleteFlow() {
  console.log("🧪 Prueba Completa: Frontend -> Backend -> S3\n");
  console.log("=" .repeat(60));

  try {
    // 1. Crear Job
    console.log("\n1️⃣ Creando Job de clustering...");
    const createResponse = await fetch(`${API_URL}/jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        extractor: "hog",
        n_clusters: 2,
        auto_delete: false,
      }),
    });

    const { job_id } = await createResponse.json();
    console.log(`✅ Job creado: ${job_id}`);

    // 2. Registrar imágenes reales de S3
    console.log("\n2️⃣ Registrando imágenes desde S3...");
    
    // Estas son las keys que probamos en el script anterior de Python
    const imageKeys = [
      "Normal_Sperm/image001.bmp",
      "Normal_Sperm/image002.bmp",
    ];

    const registerResponse = await fetch(`${API_URL}/jobs/${job_id}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keys: imageKeys }),
    });

    const registerData = await registerResponse.json();
    console.log(`✅ ${registerData.count} imágenes registradas`);

    // 3. Iniciar el job (esto descargará de S3 y procesará)
    console.log("\n3️⃣ Iniciando procesamiento...");
    const startResponse = await fetch(`${API_URL}/jobs/${job_id}/start`, {
      method: "POST",
    });

    if (!startResponse.ok) {
      throw new Error("Error al iniciar job");
    }

    console.log("✅ Procesamiento iniciado");
    console.log("⏳ Esperando a que termine el procesamiento...");

    // 4. Polling para verificar el estado
    let attempts = 0;
    const maxAttempts = 30; // 30 segundos máximo
    let finalResult = null;

    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 1000)); // Esperar 1 segundo
      
      const resultResponse = await fetch(`${API_URL}/jobs/${job_id}/result`);
      const resultData = await resultResponse.json();

      process.stdout.write(`\r   Intento ${attempts + 1}/${maxAttempts} - Status: ${resultData.status}`);

      if (resultData.status === "done") {
        finalResult = resultData;
        console.log("\n✅ Procesamiento completado!");
        break;
      } else if (resultData.status === "failed") {
        throw new Error("El job falló durante el procesamiento");
      }

      attempts++;
    }

    if (!finalResult) {
      throw new Error("Timeout: El job no terminó en 30 segundos");
    }

    // 5. Mostrar resultados
    console.log("\n4️⃣ Resultados del clustering:");
    console.log(`   - Clusters: ${finalResult.result.n_clusters}`);
    console.log(`   - Extractor: ${finalResult.result.extractor}`);
    console.log(`   - Imágenes procesadas: ${Object.keys(finalResult.result.labels).length}`);
    console.log("\n   Labels asignados:");
    for (const [key, label] of Object.entries(finalResult.result.labels)) {
      console.log(`     ${key} -> Cluster ${label}`);
    }

    // Resumen final
    console.log("\n" + "=".repeat(60));
    console.log("🎉 ¡FLUJO COMPLETO EXITOSO!");
    console.log("\n📊 Verificado:");
    console.log("   ✅ Frontend conecta con Backend");
    console.log("   ✅ Backend crea y maneja Jobs");
    console.log("   ✅ Backend descarga imágenes desde S3");
    console.log("   ✅ Backend procesa clustering HOG");
    console.log("   ✅ Backend retorna resultados al Frontend");
    console.log("\n🔗 El sistema está funcionando correctamente end-to-end");
    console.log("=" .repeat(60));

  } catch (error) {
    console.error("\n\n❌ Error en el flujo completo:");
    console.error(error.message);
    console.log("\n💡 Verifica:");
    console.log("   1. Backend corriendo en http://localhost:8000");
    console.log("   2. Credenciales de S3 configuradas");
    console.log("   3. Imágenes existen en S3");
    process.exit(1);
  }
}

testCompleteFlow();

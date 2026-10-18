# ⚡ QUANTUM SURGE 3D — PixiJS 3D WebGPU Engine Tech Demo

Tamamen özgün, yüksek tempolu ve tarayıcıda saf **WebGPU** ile çalışan 3D bilimkurgu tünel ve refleks oyunu. PixiJS v8 çekirdeği ve kapalı beta `@pixi/3d` motoru kullanılarak sıfırdan geliştirilmiştir.

## 🎮 Oynanış ve Kontroller

* **Yönlendirme:** `A` / `D` veya `Sol` / `Sağ` Ok Tuşları veya **Fare Hareketi**
* **Hiper-Hızlandırma (Quantum Boost):** `Boşluk (Spacebar)`
* **Kamera Değiştirme:** Sağ alttaki `[📷 CAMERA]` butonu (Üçüncü Şahıs / Kokpit / Sinematik Yörünge)
* **Hedef:** Kırmızı kuantum anomalilerinden (`Icosahedron` & `TorusKnot`) kaçın, altın enerji çekirdeklerini (`Hyper-Cores`) toplayarak kombonu x8'e katla!

## 🔬 Neden Bir "Teknoloji Demosu"?

1. **Saf Prosedürel 3D Geometri:** Dışarıdan hiçbir model dosyası indirilmez. Oyundaki gemi, tünel halkaları, kuantum tuzakları ve parçacıklar doğrudan `@pixi/3d`'nin yerel `ConeGeometry`, `SphereGeometry`, `CubeGeometry`, `CylinderGeometry`, `TorusGeometry` ve `TorusKnotGeometry` sınıflarıyla gerçek zamanlı üretilir.
2. **PBR Metalik & Emissive Işıklandırma:** 4 adet dinamik ışık kaynağı (Güneş Key Light, Ortam Işığı, Neon Camgöbeği & Macenta Noktasal Işıklar) ve yansımalı PBR materyaller (`Material3D`).
3. **Hibrit 2D + 3D Tek Tuval Mimarisi:** PixiJS v8'in 2D `Graphics` ve `Text` motoru ile 3D WebGPU sahnesi tek bir WebGPU tuvalinde sıfır gecikmeyle harmanlanır.
4. **Dahili Prosedürel Web Audio API:** Dış ses dosyası olmadan tarayıcının yerel ses sentezleyicisi ile oluşturulan fütüristik ses efektleri.
5. **Canlı Telemetri HUD:** Anlık FPS, hız (km/s), kat edilen mesafe ve draw call sayaçları ekranda canlı olarak akar.

## 🚀 Çalıştırma

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc type-check + vite build -> dist/
```

## Teşekkür

Huge thanks to **Zyie** and the **PixiJS team** for the `@pixi/3d` closed beta and PixiJS v8 WebGPU engine.

class StadiumBookingApp {
  constructor() {
    this.map = null;
    this.view = null;
    this.currentStadium = null;
    this.stadiums = [];
    this.filteredStadiums = [];
    this.currentStadiumIndex = 0;
    this.apiBase = "http://localhost:3000/api";

    this.init();
  }

  async init() {
    await this.loadStadiums();
    this.initMap();
    this.initEventListeners();
    this.populateTimeSlots();
  }

  initMap() {
    require(["esri/Map", "esri/views/MapView"], (Map, MapView) => {
      this.map = new Map({
        basemap: "streets-vector",
      });

      this.view = new MapView({
        container: "mapView",
        map: this.map,
        center: [31.2357, 30.0444],
        zoom: 7,
        constraints: {
          minZoom: 5,
          maxZoom: 15,
        },
      });

      this.addStadiumsToMap();
      console.log("✅ تم تهيئة الخريطة بنجاح");
    });
  }

  addStadiumsToMap() {
    require([
      "esri/layers/FeatureLayer",
      "esri/Graphic",
      "esri/geometry/Point",
      "esri/symbols/SimpleMarkerSymbol",
      "esri/renderers/UniqueValueRenderer",
    ], (
      FeatureLayer,
      Graphic,
      Point,
      SimpleMarkerSymbol,
      UniqueValueRenderer
    ) => {
      const graphics = this.stadiums.map((stadium) => {
        const attributes = {
          id: stadium.id || 0,
          name: stadium.name || "غير معروف",
          city: stadium.city || "غير محدد",
          type: stadium.type || "غير محدد",
          price_per_hour: stadium.price_per_hour || 0,
          rating: stadium.rating || 0,
          opening_hours: stadium.opening_hours || "غير محدد",
        };

        return new Graphic({
          geometry: new Point({
            longitude: stadium.longitude,
            latitude: stadium.latitude,
          }),
          attributes: attributes,
        });
      });

      const renderer = new UniqueValueRenderer({
        field: "type",
        defaultSymbol: new SimpleMarkerSymbol({
          color: [149, 165, 166, 0.9], // رمادي افتراضي
          size: 10,
          outline: {
            color: [255, 255, 255],
            width: 2,
          },
        }),
        uniqueValueInfos: [
          {
            value: "5 vs 5",
            symbol: new SimpleMarkerSymbol({
              color: [39, 174, 96, 0.9], // أخضر
              size: 12,
              outline: {
                color: [255, 255, 255],
                width: 2,
              },
            }),
            label: "5 vs 5",
          },
          {
            value: "7 vs 7",
            symbol: new SimpleMarkerSymbol({
              color: [52, 152, 219, 0.9], // أزرق
              size: 14,
              outline: {
                color: [255, 255, 255],
                width: 2,
              },
            }),
            label: "7 vs 7",
          },
          {
            value: "11 vs 11",
            symbol: new SimpleMarkerSymbol({
              color: [231, 76, 60, 0.9], // أحمر
              size: 16,
              outline: {
                color: [255, 255, 255],
                width: 2,
              },
            }),
            label: "11 vs 11",
          },
        ],
      });

      // إنشاء FeatureLayer مع الـ Renderer
      const featureLayer = new FeatureLayer({
        source: graphics,
        objectIdField: "id",
        fields: [
          { name: "id", type: "oid" },
          { name: "name", type: "string" },
          { name: "city", type: "string" },
          { name: "type", type: "string" },
          { name: "price_per_hour", type: "double" },
          { name: "rating", type: "double" },
          { name: "opening_hours", type: "string" },
        ],
        renderer: renderer,
        popupTemplate: {
          title: "{name}",
          content: `
                    <div class="popup-content">
                        <div><strong>المدينة:</strong> {city}</div>
                        <div><strong>النوع:</strong> {type}</div>
                        <div><strong>السعر:</strong> {price_per_hour} جنيه/ساعة</div>
                        <div><strong>التقييم:</strong> {rating} ⭐</div>
                        <div><strong>أوقات العمل:</strong> {opening_hours}</div>
                        <button onclick="window.app.openBookingModal({id})" 
                                style="background: #27ae60; color: white; border: none; padding: 8px 15px; border-radius: 5px; cursor: pointer; margin-top: 10px; width: 100%;">
                            حجز هذا الملعب
                        </button>
                    </div>
                `,
        },
      });

      this.map.add(featureLayer);

      console.log(
        `✅ تم إضافة ${graphics.length} ملعب إلى الخريطة مع الـ Symbology`
      );
    });
  }

  async loadStadiums(filters = {}) {
    try {
      let url = `${this.apiBase}/stadiums`;
      const params = new URLSearchParams();

      if (filters.city) params.append("city", filters.city);
      if (filters.type) params.append("type", filters.type);
      if (filters.max_price) params.append("max_price", filters.max_price);
      if (filters.search) params.append("search", filters.search);

      if (params.toString()) {
        url += "/search?" + params.toString();
      }

      const response = await fetch(url);
      if (!response.ok) throw new Error("فشل في جلب البيانات");

      this.stadiums = await response.json();
      this.filteredStadiums = [...this.stadiums]; // نسخة للبحث
      this.displayStadiumsList();

      // Add this line to populate the cities dropdown
      this.populateCityFilter();
    } catch (error) {
      console.error("Error loading stadiums:", error);
      this.showError("حدث خطأ في تحميل الملاعب");
    }
  }

  populateCityFilter() {
    const cityFilter = document.getElementById("cityFilter");

    const cities = [
      ...new Set(this.stadiums.map((stadium) => stadium.city)),
    ].sort();

    while (cityFilter.children.length > 1) {
      cityFilter.removeChild(cityFilter.lastChild);
    }

    cities.forEach((city) => {
      const option = new Option(city, city);
      cityFilter.appendChild(option);
    });
  }

  displayStadiumsList() {
    const container = document.getElementById("stadiumsContainer");

    if (this.stadiums.length === 0) {
      container.innerHTML =
        '<div class="loading">لا توجد ملاعب متطابقة مع البحث</div>';
      return;
    }

    container.innerHTML = this.stadiums
      .map(
        (stadium) => `
            <div class="stadium-item" data-id="${stadium.id}">
                <div class="stadium-name">${stadium.name}</div>
                <div class="stadium-info">
                    <span>📍 ${stadium.city}</span>
                    <span>⭐ ${stadium.rating}</span>
                    <span>💰 ${stadium.price_per_hour} جنيه</span>
                </div>
                <div class="stadium-details">
                    <span>🎯 ${stadium.type}</span>
                    <span>🕒 ${stadium.opening_hours}</span>
                </div>
                <div class="stadium-actions">
                    <button class="details-btn" onclick="app.showStadiumDetails(${stadium.id})">تفاصيل</button>
                    <button class="book-btn" onclick="app.openBookingModal(${stadium.id})">حجز</button>
                    <button class="goto-btn" onclick="app.goToStadium(${stadium.id})">🗺️ عرض</button>
                </div>
            </div>
        `
      )
      .join("");
  }

  async applyFilters() {
    const filters = {
      city: document.getElementById("cityFilter").value,
      type: document.getElementById("typeFilter").value,
      max_price: document.getElementById("priceFilter").value,
    };

    const searchText = document.getElementById("globalSearch").value.trim();
    if (searchText) {
      filters.search = searchText;
    }

    this.showLoading(true);

    try {
      await this.loadStadiums(filters);
      this.updateMapWithFilteredStadiums();
      this.addSearchEffects();
      this.showResultsCount();
    } catch (error) {
      console.error("Search error:", error);
      this.showError("حدث خطأ في البحث");
    } finally {
      this.showLoading(false);
    }
  }

  updateMapWithFilteredStadiums() {
    require(["esri/layers/FeatureLayer"], (FeatureLayer) => {
      this.map.layers.removeAll();
      this.addStadiumsToMap();

      if (this.stadiums.length > 0) {
        this.zoomToSearchResults();
      }
    });
  }

  zoomToSearchResults() {
    require(["esri/geometry/Extent"], (Extent) => {
      if (this.stadiums.length === 0) return;

      let minLongitude = 180;
      let maxLongitude = -180;
      let minLatitude = 90;
      let maxLatitude = -90;

      this.stadiums.forEach((stadium) => {
        if (stadium.longitude < minLongitude) minLongitude = stadium.longitude;
        if (stadium.longitude > maxLongitude) maxLongitude = stadium.longitude;
        if (stadium.latitude < minLatitude) minLatitude = stadium.latitude;
        if (stadium.latitude > maxLatitude) maxLatitude = stadium.latitude;
      });

      const margin = 0.1;
      const extent = new Extent({
        xmin: minLongitude - margin,
        xmax: maxLongitude + margin,
        ymin: minLatitude - margin,
        ymax: maxLatitude + margin,
        spatialReference: { wkid: 4326 },
      });

      this.view.goTo(extent);
    });
  }

  goToStadium(stadiumId) {
    const stadium = this.stadiums.find((s) => s.id === stadiumId);
    if (!stadium) return;

    require(["esri/geometry/Point"], (Point) => {
      this.view
        .goTo({
          target: new Point({
            longitude: stadium.longitude,
            latitude: stadium.latitude,
          }),
          zoom: 14,
        })
        .then(() => {
          this.highlightStadium(stadiumId);
          this.showNotification(`الانتقال إلى ${stadium.name}`, "success");
        });
    });
  }

  highlightStadium(stadiumId) {
    require(["esri/views/2d/layers/FeatureLayerView"], (FeatureLayerView) => {
      this.view
        .whenLayerView(this.map.layers.getItemAt(0))
        .then((layerView) => {
          layerView.highlight(stadiumId);

          setTimeout(() => {
            layerView.highlightRemove();
          }, 3000);
        });
    });
  }

  navigateStadiums(direction = "next") {
    if (this.filteredStadiums.length === 0) {
      this.showNotification("لا توجد ملاعب للتنقل بينها", "error");
      return;
    }

    if (direction === "next") {
      this.currentStadiumIndex =
        (this.currentStadiumIndex + 1) % this.filteredStadiums.length;
    } else {
      this.currentStadiumIndex =
        (this.currentStadiumIndex - 1 + this.filteredStadiums.length) %
        this.filteredStadiums.length;
    }

    const stadium = this.filteredStadiums[this.currentStadiumIndex];
    this.goToStadium(stadium.id);

    this.updateNavigationBar();
  }

  updateNavigationBar() {
    const navBar =
      document.getElementById("navigationBar") || this.createNavigationBar();
    const counter = navBar.querySelector(".nav-counter");
    const stadium = this.filteredStadiums[this.currentStadiumIndex];

    if (counter && stadium) {
      counter.textContent = `${this.currentStadiumIndex + 1} / ${
        this.filteredStadiums.length
      } - ${stadium.name}`;
    }
  }

  createNavigationBar() {
    const navBar = document.createElement("div");
    navBar.id = "navigationBar";
    navBar.style.cssText = `
            position: absolute;
            top: 20px;
            left: 20px;
            background: rgba(44, 62, 80, 0.9);
            color: white;
            padding: 15px;
            border-radius: 10px;
            z-index: 1000;
            box-shadow: 0 4px 15px rgba(0,0,0,0.3);
        `;

    navBar.innerHTML = `
            <div style="margin-bottom: 10px; font-weight: bold;">🔍 التنقل بين الملاعب</div>
            <div class="nav-counter" style="margin-bottom: 10px;">0 / 0</div>
            <div style="display: flex; gap: 10px;">
                <button onclick="app.navigateStadiums('prev')" style="background: #3498db; color: white; border: none; padding: 8px 15px; border-radius: 5px; cursor: pointer;">⏪ السابق</button>
                <button onclick="app.navigateStadiums('next')" style="background: #27ae60; color: white; border: none; padding: 8px 15px; border-radius: 5px; cursor: pointer;">التالي ⏩</button>
                <button onclick="document.getElementById('navigationBar').remove()" style="background: #e74c3c; color: white; border: none; padding: 8px 15px; border-radius: 5px; cursor: pointer;">❌ إغلاق</button>
            </div>
        `;

    document.querySelector(".map-area").appendChild(navBar);
    return navBar;
  }

  addSearchEffects() {
    const mapView = document.getElementById("mapView");
    if (mapView) {
      mapView.classList.add("search-active");
      setTimeout(() => {
        mapView.classList.remove("search-active");
      }, 1000);
    }

    if (this.stadiums.length > 0) {
      setTimeout(() => {
        this.createNavigationBar();
        this.updateNavigationBar();
      }, 1000);
    }
  }

  showResultsCount() {
    const count = this.stadiums.length;
    this.filteredStadiums = [...this.stadiums];
    this.currentStadiumIndex = 0;

    let message = "";
    if (count === 0) {
      message = "❌ لم يتم العثور على ملاعب";
    } else if (count === 1) {
      message = "✅ تم العثور على ملعب واحد";
    } else {
      message = `✅ تم العثور على ${count} ملاعب - استخدم شريط التنقل للتمرير`;
    }

    this.showNotification(message, "success");
  }

  showNotification(message, type = "info") {
    const notification = document.createElement("div");
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: ${
              type === "success"
                ? "#27ae60"
                : type === "error"
                ? "#e74c3c"
                : "#3498db"
            };
            color: white;
            padding: 12px 20px;
            border-radius: 5px;
            z-index: 1000;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            animation: slideInRight 0.3s ease;
        `;

    document.body.appendChild(notification);

    setTimeout(() => {
      if (notification.parentElement) {
        notification.style.animation = "slideOutRight 0.3s ease";
        setTimeout(() => notification.remove(), 300);
      }
    }, 3000);
  }

  showLoading(show = true) {
    let loader = document.getElementById("searchLoader");

    if (show && !loader) {
      loader = document.createElement("div");
      loader.id = "searchLoader";
      loader.innerHTML = "🔍 جاري البحث...";
      loader.style.cssText = `
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(255,255,255,0.9);
                padding: 15px 25px;
                border-radius: 25px;
                z-index: 1000;
                box-shadow: 0 4px 15px rgba(0,0,0,0.3);
                font-weight: bold;
            `;
      document.querySelector(".map-area").appendChild(loader);
    } else if (!show && loader) {
      loader.remove();
    }
  }

  async openBookingModal(stadiumId) {
    this.currentStadium = this.stadiums.find((s) => s.id === stadiumId);

    if (!this.currentStadium) {
      this.showError("الملعب غير موجود");
      return;
    }

    document.getElementById(
      "modalTitle"
    ).textContent = `📅 حجز ${this.currentStadium.name}`;
    document.getElementById(
      "priceSummary"
    ).textContent = `💰 الإجمالي: ${this.currentStadium.price_per_hour} جنيه/ساعة`;

    const today = new Date().toISOString().split("T")[0];
    document.getElementById("bookingDate").value = today;
    document.getElementById("bookingDate").min = today;

    this.showModal();
    await this.checkAvailability();
  }

  async checkAvailability() {
    if (!this.currentStadium) return;

    const date = document.getElementById("bookingDate").value;
    if (!date) return;

    try {
      const response = await fetch(
        `${this.apiBase}/bookings/availability/${this.currentStadium.id}?date=${date}`
      );

      if (!response.ok) throw new Error("فشل في التحقق من التوافر");

      const result = await response.json();

      const availabilityInfo = document.createElement("div");
      availabilityInfo.className = result.available
        ? "availability-available"
        : "availability-unavailable";

      if (result.available) {
        availabilityInfo.innerHTML = "✅ هذا الموعد متاح للحجز";
      } else {
        availabilityInfo.innerHTML =
          "❌ هذا الموعد غير متاح - هناك حجوزات موجودة";
      }

      const existingInfo = document.querySelector(".availability-info");
      if (existingInfo) {
        existingInfo.replaceWith(availabilityInfo);
      } else {
        availabilityInfo.className += " availability-info";
        document.querySelector(".modal-content form").prepend(availabilityInfo);
      }
    } catch (error) {
      console.error("Error checking availability:", error);
    }
  }

  resetFilters() {
    document.getElementById("cityFilter").value = "";
    document.getElementById("typeFilter").value = "";
    document.getElementById("priceFilter").value = "150";
    document.getElementById("priceValue").textContent = "150";
    document.getElementById("globalSearch").value = "";

    this.loadStadiums().then(() => {
      this.updateMapWithFilteredStadiums();
    });
  }

  populateTimeSlots() {
    const startSelect = document.getElementById("startTime");
    const endSelect = document.getElementById("endTime");

    while (startSelect.children.length > 1)
      startSelect.removeChild(startSelect.lastChild);
    while (endSelect.children.length > 1)
      endSelect.removeChild(endSelect.lastChild);

    for (let hour = 8; hour <= 22; hour++) {
      const time = `${hour.toString().padStart(2, "0")}:00`;
      startSelect.appendChild(new Option(time, time));
      endSelect.appendChild(new Option(time, time));
    }
  }

  showStadiumDetails(stadiumId) {
    const stadium = this.stadiums.find((s) => s.id === stadiumId);
    if (stadium) {
      const details = `
                ⚽ <b>${stadium.name}</b>
                📍 <b>المدينة:</b> ${stadium.city}
                💰 <b>السعر:</b> ${stadium.price_per_hour} جنيه/ساعة
                ⭐ <b>التقييم:</b> ${stadium.rating}/5
                🎯 <b>النوع:</b> ${stadium.type}
                🕒 <b>أوقات العمل:</b> ${stadium.opening_hours}
            `;

      alert(details);
    }
  }

  showError(message) {
    const existingError = document.querySelector(".error-message");
    if (existingError) existingError.remove();

    const errorDiv = document.createElement("div");
    errorDiv.className = "error-message";
    errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #e74c3c;
            color: white;
            padding: 15px 20px;
            border-radius: 5px;
            z-index: 10000;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        `;
    errorDiv.textContent = message;

    document.body.appendChild(errorDiv);

    setTimeout(() => {
      if (errorDiv.parentElement) {
        errorDiv.remove();
      }
    }, 5000);
  }

  initEventListeners() {
    document.getElementById("applyFilters").addEventListener("click", () => {
      this.applyFilters();
    });

    document.getElementById("resetFilters").addEventListener("click", () => {
      this.resetFilters();
    });

    document.getElementById("searchBtn").addEventListener("click", () => {
      this.applyFilters();
    });

    document
      .getElementById("globalSearch")
      .addEventListener("keypress", (e) => {
        if (e.key === "Enter") this.applyFilters();
      });

    document.getElementById("priceFilter").addEventListener("input", (e) => {
      document.getElementById("priceValue").textContent = e.target.value;
    });

    document.getElementById("closeModal").addEventListener("click", () => {
      this.hideModal();
    });

    document.getElementById("cancelBooking").addEventListener("click", () => {
      this.hideModal();
    });

    document.getElementById("bookingManager").addEventListener("click", () => {
      const phone = prompt("الرجاء إدخال رقم هاتفك لعرض الحجوزات:");
      if (phone) {
        this.showUserBookings(phone);
      }
    });

    document.getElementById("bookingForm").addEventListener("submit", (e) => {
      e.preventDefault();
      this.submitBooking();
    });

    document.getElementById("bookingModal").addEventListener("click", (e) => {
      if (e.target.id === "bookingModal") {
        this.hideModal();
      }
    });

    document.getElementById("startTime").addEventListener("change", () => {
      this.updatePrice();
    });

    document.getElementById("endTime").addEventListener("change", () => {
      this.updatePrice();
    });

    document.getElementById("bookingDate").addEventListener("change", () => {
      this.checkAvailability();
    });
  }

  updatePrice() {
    if (!this.currentStadium) return;

    const startTime = document.getElementById("startTime").value;
    const endTime = document.getElementById("endTime").value;

    if (startTime && endTime) {
      const start = parseInt(startTime.split(":")[0]);
      const end = parseInt(endTime.split(":")[0]);
      const hours = end - start;

      if (hours > 0) {
        const totalPrice = this.currentStadium.price_per_hour * hours;
        document.getElementById(
          "priceSummary"
        ).textContent = `💰 الإجمالي: ${totalPrice} جنيه (${hours} ساعة)`;
      }
    }
  }

  async submitBooking() {
    if (!this.currentStadium) return;

    const startTime = document.getElementById("startTime").value;
    const endTime = document.getElementById("endTime").value;

    if (startTime >= endTime) {
      this.showError("وقت النهاية يجب أن يكون بعد وقت البداية");
      return;
    }

    const formData = {
      stadium_id: this.currentStadium.id,
      customer_name: document.getElementById("customerName").value,
      customer_phone: document.getElementById("customerPhone").value,
      customer_email: document.getElementById("customerEmail").value,
      booking_date: document.getElementById("bookingDate").value,
      start_time: startTime,
      end_time: endTime,
      total_price: this.calculateTotalPrice(),
    };

    try {
      const response = await fetch(`${this.apiBase}/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (response.ok) {
        alert("✅ " + result.message);
        this.hideModal();
      } else {
        this.showError("❌ " + (result.error || "حدث خطأ في الحجز"));
      }
    } catch (error) {
      console.error("Error submitting booking:", error);
      this.showError("❌ حدث خطأ في الحجز. الرجاء المحاولة مرة أخرى.");
    }
  }

  calculateTotalPrice() {
    const startTime = document.getElementById("startTime").value;
    const endTime = document.getElementById("endTime").value;

    if (startTime && endTime) {
      const start = parseInt(startTime.split(":")[0]);
      const end = parseInt(endTime.split(":")[0]);
      const hours = end - start;

      return this.currentStadium.price_per_hour * hours;
    }

    return this.currentStadium.price_per_hour;
  }

  async showUserBookings(phone) {
    try {
      const response = await fetch(`${this.apiBase}/bookings/${phone}`);
      const bookings = await response.json();

      if (bookings.length === 0) {
        alert("لا توجد حجوزات لهذا الرقم");
        return;
      }

      const bookingsList = bookings
        .map(
          (booking) => `
                📅 ${booking.booking_date} | 🕐 ${booking.start_time}-${
            booking.end_time
          }
                ⚽ ${booking.stadium_name}
                💰 ${booking.total_price} جنيه
                ${booking.status === "cancelled" ? "❌ ملغى" : "✅ مؤكد"}
            `
        )
        .join("\n\n");

      alert(`حجوزاتك:\n\n${bookingsList}`);
    } catch (error) {
      console.error("Error loading bookings:", error);
      this.showError("❌ حدث خطأ في تحميل الحجوزات");
    }
  }

  showModal() {
    document.getElementById("bookingModal").style.display = "block";
    document.body.style.overflow = "hidden";
  }

  hideModal() {
    document.getElementById("bookingModal").style.display = "none";
    document.body.style.overflow = "";
    document.getElementById("bookingForm").reset();

    const availabilityInfo = document.querySelector(".availability-info");
    if (availabilityInfo) availabilityInfo.remove();

    this.currentStadium = null;
  }
}

let app;
document.addEventListener("DOMContentLoaded", () => {
  app = new StadiumBookingApp();
});

window.app = app;

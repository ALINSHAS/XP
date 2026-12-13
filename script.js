document.addEventListener("DOMContentLoaded", () => {
    let cart = JSON.parse(localStorage.getItem("xp_cart")) || [];

    const cartCountEls = document.querySelectorAll(".cart-count");
    const cartItemsEl = document.getElementById("cart-items");
    const cartTotalEl = document.getElementById("cart-total");
    const checkoutBtn = document.getElementById("checkout-btn");
    const searchInput = document.querySelector(".search-bar");
    const searchForm = document.querySelector(".search-form");
    const searchDropdown = document.getElementById("search-results");
    const saveNowBtn = document.getElementById("save-now-btn");
    const toastEl = document.getElementById("toast-msg");

    let toastTimer = null;

    function showToast(message) {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.classList.remove("show");
        }, 2200);
    }

    function updateCartUI() {
        cartCountEls.forEach((el) => {
            el.textContent = cart.length;
        });
        localStorage.setItem("xp_cart", JSON.stringify(cart));

        if (!cartItemsEl || !cartTotalEl) return;

        if (cart.length === 0) {
            cartItemsEl.innerHTML = `<p class="text-secondary mb-0">Your cart is empty.</p>`;
            cartTotalEl.textContent = "₹0";
            return;
        }

        let total = 0;
        cartItemsEl.innerHTML = cart
            .map((item, index) => {
                total += item.price;
                return `
                    <div class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom border-secondary">
                        <div>
                            <h6 class="mb-0">${item.title}</h6>
                            <small class="text-info">₹${item.price.toLocaleString("en-IN")}</small>
                        </div>
                        <button type="button" class="btn btn-sm btn-outline-danger remove-item" data-index="${index}" aria-label="Remove ${item.title}">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                `;
            })
            .join("");

        cartTotalEl.textContent = `₹${total.toLocaleString("en-IN")}`;

        document.querySelectorAll(".remove-item").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                const idx = Number(e.currentTarget.dataset.index);
                const removed = cart[idx];
                cart.splice(idx, 1);
                updateCartUI();
                if (removed) {
                    showToast(`Removed ${removed.title}`);
                }
            });
        });
    }

    function addToCart(title, price) {
        if (!title || Number.isNaN(price)) return;
        cart.push({ title, price });
        updateCartUI();
        showToast(`Added ${title} (₹${price.toLocaleString("en-IN")})`);
    }

    // Build catalog with cover images from cards, banners, and upcoming games
    function getCatalog() {
        const items = [];
        const seen = new Set();

        document.querySelectorAll(".game-card, .upcoming-game, .game-banner").forEach((el) => {
            const heading = el.querySelector("h4, h3");
            const img = el.querySelector("img");
            const title = (el.dataset.title || (heading ? heading.textContent : "") || (img ? img.alt : "")).trim();
            if (!title) return;

            const key = title.toLowerCase();
            if (seen.has(key)) return;
            seen.add(key);

            const rawPrice = el.dataset.price;
            const price = rawPrice !== undefined && rawPrice !== "" ? Number(rawPrice) : null;
            const statusText = !rawPrice && el.querySelector("p") ? el.querySelector("p").textContent.trim() : "";
            const imgSrc = img ? (img.getAttribute("src") || img.currentSrc || "") : "";

            items.push({
                title,
                price,
                statusText,
                img: imgSrc
            });
        });

        return items;
    }

    const catalog = getCatalog();
    const recommendedTitles = [
        "Grand Theft Auto V",
        "Elden Ring",
        "Ghost of Tsushima",
        "God of War Ragnarök",
        "GTA VI"
    ];

    function renderSearchItem(game) {
        const priceLabel = game.price !== null
            ? `₹${game.price.toLocaleString("en-IN")}`
            : (game.statusText || "Store");

        const thumbHtml = game.img
            ? `<img class="search-item-thumb" src="${game.img}" alt="${game.title}" loading="lazy">`
            : `<div class="search-item-thumb"></div>`;

        const actionHtml = game.price !== null
            ? `<button type="button" class="search-add-btn" data-title="${game.title}" data-price="${game.price}">+ Cart</button>`
            : `<span class="search-item-meta">${priceLabel}</span>`;

        return `
            <div class="search-item" data-title="${game.title}" data-price="${game.price ?? ""}">
                <div class="search-item-left">
                    ${thumbHtml}
                    <div>
                        <div class="search-item-title">${game.title}</div>
                        <div class="search-item-meta">${priceLabel}</div>
                    </div>
                </div>
                ${actionHtml}
            </div>
        `;
    }

    function renderSearchDropdown(query = "") {
        if (!searchDropdown) return;
        const clean = query.toLowerCase().trim();

        const recommendedList = catalog
            .filter((g) => recommendedTitles.includes(g.title))
            .slice(0, 4);

        if (!clean) {
            searchDropdown.innerHTML = `
                <div class="search-section-label">Recommended</div>
                ${recommendedList.map(renderSearchItem).join("")}
            `;
        } else {
            const matches = catalog.filter((g) => g.title.toLowerCase().includes(clean));
            const fallbackRecs = recommendedList
                .filter((g) => !matches.some((m) => m.title.toLowerCase() === g.title.toLowerCase()))
                .slice(0, 3);

            const matchesHtml = matches.length
                ? `
                    <div class="search-section-label">Search Results</div>
                    ${matches.map(renderSearchItem).join("")}
                  `
                : `<div class="search-item-meta px-2 py-2">No games found for "${query}".</div>`;

            const recHtml = fallbackRecs.length
                ? `
                    <div class="search-section-label mt-2">Recommended</div>
                    ${fallbackRecs.map(renderSearchItem).join("")}
                  `
                : "";

            searchDropdown.innerHTML = matchesHtml + recHtml;
        }

        searchDropdown.classList.add("open");

        searchDropdown.querySelectorAll(".search-add-btn").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                addToCart(btn.dataset.title, Number(btn.dataset.price));
            });
        });

        searchDropdown.querySelectorAll(".search-item").forEach((row) => {
            row.addEventListener("click", () => {
                const price = Number(row.dataset.price);
                if (row.dataset.price !== "" && !Number.isNaN(price)) {
                    addToCart(row.dataset.title, price);
                }
            });
        });
    }

    function filterPageCards(query) {
        const clean = query.toLowerCase().trim();
        document.querySelectorAll(".game-card, .upcoming-game").forEach((card) => {
            const heading = card.querySelector("h4, h3");
            const title = heading ? heading.textContent.toLowerCase() : "";
            card.style.display = title.includes(clean) ? "flex" : "none";
        });
    }

    // Banner Add to Cart buttons
    document.querySelectorAll(".banner-button").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const banner = btn.closest(".game-banner");
            const title = banner.dataset.title || banner.querySelector("img").alt;
            const price = Number(banner.dataset.price);
            addToCart(title, price);
        });
    });

    // Summer Sale game cards
    document.querySelectorAll(".game-card").forEach((card) => {
        card.addEventListener("click", () => {
            const title = card.dataset.title || card.querySelector("h4").textContent.trim();
            const price = Number(card.dataset.price);
            addToCart(title, price);
        });
    });

    // Featured Deals with prices in Upcoming section
    document.querySelectorAll(".upcoming-game[data-price]").forEach((item) => {
        item.addEventListener("click", () => {
            const title = item.dataset.title || item.querySelector("h3").textContent.trim();
            const price = Number(item.dataset.price);
            addToCart(title, price);
        });
    });

    // Summer Sale "Save Now" scroll
    if (saveNowBtn) {
        saveNowBtn.addEventListener("click", () => {
            const saleGames = document.querySelector(".sale-games");
            if (saleGames) {
                saleGames.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        });
    }

    // Search events
    if (searchInput) {
        searchInput.addEventListener("focus", (e) => {
            renderSearchDropdown(e.target.value);
        });

        searchInput.addEventListener("input", (e) => {
            renderSearchDropdown(e.target.value);
            filterPageCards(e.target.value);
        });
    }

    if (searchForm) {
        searchForm.addEventListener("submit", (e) => {
            e.preventDefault();
            if (searchInput) {
                renderSearchDropdown(searchInput.value);
            }
        });
    }

    document.addEventListener("click", (e) => {
        if (!searchDropdown) return;
        const clickedInside = e.target.closest(".search-wrapper");
        if (!clickedInside) {
            searchDropdown.classList.remove("open");
        }
    });

    // Checkout
    if (checkoutBtn) {
        checkoutBtn.addEventListener("click", () => {
            if (cart.length === 0) {
                showToast("Your cart is empty");
                return;
            }
            alert("Order placed! Thank you for shopping at XP.");
            cart = [];
            updateCartUI();
        });
    }

    updateCartUI();
});

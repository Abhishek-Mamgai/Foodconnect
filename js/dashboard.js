/* =============================================
   FoodConnect — Dashboard Role Switching
   Toggles between Donor, Volunteer, NGO panels
   Now with real backend API integration
   ============================================= */

document.addEventListener('DOMContentLoaded', () => {

  const donorDash = document.getElementById('donorDashboard');
  const volunteerDash = document.getElementById('volunteerDashboard');
  const ngoDash = document.getElementById('ngoDashboard');
  const userRoleBadge = document.getElementById('userRoleBadge');

  const dashboards = { donor: donorDash, volunteer: volunteerDash, ngo: ngoDash };
  
  // Logout logic
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      Auth.logout();
    });
  }

  /* ---------- Check auth state ---------- */
  if (!Auth.isLoggedIn()) {
    window.location.href = 'login.html';
    return;
  }

  /* ---------- Initialize Dashboard ---------- */
  async function initDashboard() {
    let user = Auth.getUser();
    let role = user ? user.role : (localStorage.getItem('fc_user_type') || 'donor');

    // Try to fetch fresh profile from API
    try {
      const profileData = await Auth.getProfile();
      user = profileData.user;
      localStorage.setItem('fc_user', JSON.stringify(user));
      localStorage.setItem('fc_user_type', user.role);
      localStorage.setItem('fc_role', user.role);
      role = user.role;
    } catch (err) {
      console.warn('Could not fetch profile, using cached data:', err);
    }

    // Set username
    const userName = document.getElementById('userName');
    if (userName && user) {
      userName.textContent = user.name ? user.name.split(' ')[0] : 'User';
    }

    // Set badge text
    if (userRoleBadge) {
      if (role === 'donor') {
        userRoleBadge.innerHTML = '🏪 Donor Portal';
        userRoleBadge.className = 'tag tag-emerald';
      } else if (role === 'volunteer') {
        userRoleBadge.innerHTML = '🛵 Volunteer Portal';
        userRoleBadge.className = 'tag tag-amber';
      } else if (role === 'ngo') {
        userRoleBadge.innerHTML = '🏛️ NGO Portal';
        userRoleBadge.className = 'tag tag-blue';
      }
    }

    // Hide all
    Object.values(dashboards).forEach(d => {
      if (d) {
        d.style.display = 'none';
        d.style.opacity = '0';
      }
    });

    // Show selected
    const target = dashboards[role];
    if (target) {
      target.style.display = 'block';

      // Load real data based on role
      if (role === 'donor') {
        await loadDonorData(user);
      } else if (role === 'volunteer') {
        await loadVolunteerData(user);
      } else if (role === 'ngo') {
        await loadNgoData(user);
      }

      // Trigger entrance animation
      requestAnimationFrame(() => {
        target.style.transition = 'opacity 0.4s ease';
        target.style.opacity = '1';
      });

      // Re-observe animate-on-scroll children
      const animEls = target.querySelectorAll('[data-animate]');
      animEls.forEach(el => {
        el.classList.remove('revealed');
        setTimeout(() => {
          el.classList.add('revealed');
        }, 50);
      });
    }
  }

  /* =============================================
     Donor Dashboard Data Loading
     ============================================= */
  async function loadDonorData(user) {
    // Update stat cards with user stats
    if (user && user.stats) {
      updateStatCard(donorDash, 0, user.stats.totalDonations);
      updateStatCard(donorDash, 1, user.stats.totalMealsDonated);
      updateStatCard(donorDash, 2, user.stats.totalRequestsFulfilled);
    }

    // Load real donation listings
    try {
      const data = await DonationsAPI.myDonations();
      const listingsContainer = donorDash.querySelector('.dash-card-body:last-of-type') ||
        donorDash.querySelectorAll('.dash-card-body')[1];

      if (listingsContainer && data.donations && data.donations.length > 0) {
        listingsContainer.innerHTML = data.donations.map(d => `
          <div class="listing-item">
            <div class="listing-thumb">${getFoodEmoji(d.foodName)}</div>
            <div class="listing-info">
              <h4>${escapeHtml(d.foodName)}</h4>
              <p>${d.quantity} servings • ${getTimeAgo(d.createdAt)}</p>
            </div>
            <span class="tag ${getStatusTagClass(d.status)}">${capitalizeFirst(d.status)}</span>
          </div>
        `).join('');
      }
    } catch (err) {
      console.warn('Could not load donations:', err);
    }

    // Check for incoming NGO requests
    try {
      const reqData = await RequestsAPI.list('open');
      const donorReqContainer = document.getElementById('activeNgoRequestContainer');
      if (donorReqContainer && reqData.requests && reqData.requests.length > 0) {
        const urgentReq = reqData.requests.find(r => r.urgency === 'critical' || r.urgency === 'high') || reqData.requests[0];
        
        document.getElementById('donorNgoReqType').textContent = capitalizeFirst(urgentReq.type);
        document.getElementById('donorNgoReqQty').textContent = urgentReq.quantity;
        document.getElementById('donorNgoReqUrgency').textContent = capitalizeFirst(urgentReq.urgency);
        
        donorReqContainer.style.display = 'block';

        const fulfillBtn = document.getElementById('fulfillNgoReqBtn');
        if (fulfillBtn && !fulfillBtn.dataset.bound) {
          fulfillBtn.dataset.bound = 'true';
          fulfillBtn.addEventListener('click', async () => {
            try {
              await RequestsAPI.fulfill(urgentReq._id);
              fulfillBtn.textContent = 'Accepted ✓';
              fulfillBtn.style.background = 'var(--emerald-700)';
              setTimeout(() => {
                donorReqContainer.style.display = 'none';
              }, 1500);
            } catch (err) {
              console.error('Fulfill error:', err);
            }
          });
        }
      }
    } catch (err) {
      console.warn('Could not load requests:', err);
    }
  }

  /* =============================================
     Volunteer Dashboard Data Loading
     ============================================= */
  async function loadVolunteerData(user) {
    // Update stat cards with user stats
    if (user && user.stats) {
      updateStatCard(volunteerDash, 0, user.stats.totalPickups);
    }

    // Load available pickups
    try {
      const data = await PickupsAPI.available();
      const pickupList = volunteerDash.querySelector('.pickup-list');

      if (pickupList && data.donations && data.donations.length > 0) {
        pickupList.innerHTML = data.donations.map(d => `
          <div class="pickup-item" data-donation-id="${d._id}">
            <div class="pickup-marker ${d.status === 'open' ? 'normal' : 'urgent'}">
              ${d.status === 'open' ? '🟢' : '🔴'}
            </div>
            <div class="pickup-info">
              <h4>${escapeHtml(d.donor?.organization || d.donor?.name || 'Donor')} — ${d.quantity} ${d.foodName}</h4>
              <p>${escapeHtml(d.pickupAddress || 'Nearby')} • Best before ${d.bestBefore}</p>
            </div>
            <div class="pickup-actions">
              <button class="btn btn-primary btn-sm btn-spring ripple-effect" onclick="acceptPickup('${d._id}', this)">Accept</button>
            </div>
          </div>
        `).join('');

        // Update pending count
        updateStatCard(volunteerDash, 1, data.donations.length);
      } else if (pickupList) {
        pickupList.innerHTML = `
          <div style="text-align:center; padding: 30px; color: var(--color-text-muted);">
            <div style="font-size: 32px; margin-bottom: 8px;">✨</div>
            <p>No available pickups right now. Check back soon!</p>
          </div>
        `;
      }
    } catch (err) {
      console.warn('Could not load available pickups:', err);
    }
  }

  /* =============================================
     NGO Dashboard Data Loading
     ============================================= */
  async function loadNgoData(user) {
    // Update stat cards with user stats
    if (user && user.stats) {
      updateStatCard(ngoDash, 2, user.stats.familiesServed);
    }

    // Load NGO's own requests
    try {
      const data = await RequestsAPI.myRequests();
      const requestList = ngoDash.querySelector('.request-list');

      if (requestList && data.requests && data.requests.length > 0) {
        requestList.innerHTML = data.requests.map(r => `
          <div class="request-item">
            <div class="request-icon">${getRequestEmoji(r.type)}</div>
            <div class="request-info">
              <h4>${capitalizeFirst(r.type)} for ${r.quantity} people</h4>
              <p>${getTimeAgo(r.createdAt)} • ${capitalizeFirst(r.urgency)} urgency</p>
            </div>
            <span class="tag ${getStatusTagClass(r.status)}">${capitalizeFirst(r.status)}</span>
          </div>
        `).join('');
      }
    } catch (err) {
      console.warn('Could not load NGO requests:', err);
    }

    // Check for incoming donation invites
    try {
      const donData = await DonationsAPI.list('open');
      const inviteSection = document.getElementById('incomingInvitesSection');

      if (inviteSection && donData.donations && donData.donations.length > 0) {
        const latestDonation = donData.donations[0];
        document.getElementById('inviteFoodName').textContent = latestDonation.foodName;
        document.getElementById('inviteQuantity').textContent = latestDonation.quantity;
        inviteSection.style.display = 'block';

        // Store for the map modal
        window._latestDonationForReview = latestDonation;
      }
    } catch (err) {
      console.warn('Could not load donation invites:', err);
    }
  }

  /* =============================================
     Helper Functions
     ============================================= */
  function updateStatCard(dashboard, index, value) {
    if (!dashboard) return;
    const statCards = dashboard.querySelectorAll('.stat-value');
    if (statCards[index]) {
      const formatted = typeof value === 'number' && value >= 1000
        ? value.toLocaleString()
        : value;
      statCards[index].textContent = formatted;
      statCards[index].removeAttribute('data-target'); // prevent counter animation override
    }
  }

  function getStatusTagClass(status) {
    const map = {
      'open': 'tag-slate',
      'matched': 'tag-emerald',
      'in_transit': 'tag-warning',
      'delivered': 'tag-emerald',
      'fulfilled': 'tag-emerald',
      'accepted': 'tag-warning',
      'picked_up': 'tag-warning'
    };
    return map[status] || 'tag-slate';
  }

  function getFoodEmoji(name) {
    const lower = name.toLowerCase();
    if (lower.includes('biryani') || lower.includes('rice')) return '🍲';
    if (lower.includes('salad') || lower.includes('vegetable')) return '🥗';
    if (lower.includes('bread') || lower.includes('bakery')) return '🥖';
    if (lower.includes('dal') || lower.includes('curry')) return '🍛';
    if (lower.includes('fruit') || lower.includes('apple')) return '🍎';
    if (lower.includes('paneer') || lower.includes('tikka')) return '🧀';
    if (lower.includes('milk') || lower.includes('dairy')) return '🥛';
    return '🍽️';
  }

  function getRequestEmoji(type) {
    const map = {
      'cooked': '🍲',
      'raw': '🥦',
      'packaged': '🥫',
      'produce': '🥬',
      'dairy': '🥛'
    };
    return map[type] || '🍽️';
  }

  function capitalizeFirst(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1).replace(/_/g, ' ');
  }

  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function getTimeAgo(dateStr) {
    if (!dateStr) return 'Recently';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
  }

  // Make acceptPickup globally available for onclick handlers
  window.acceptPickup = async function(donationId, btnElement) {
    try {
      btnElement.textContent = 'Accepting...';
      btnElement.disabled = true;

      await PickupsAPI.accept(donationId);

      btnElement.textContent = 'Accepted ✓';
      btnElement.style.background = 'var(--emerald-700)';

      const item = btnElement.closest('.pickup-item');
      setTimeout(() => {
        if (item) {
          item.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
          item.style.opacity = '0';
          item.style.transform = 'translateX(20px)';
          setTimeout(() => {
            item.style.height = item.offsetHeight + 'px';
            requestAnimationFrame(() => {
              item.style.height = '0';
              item.style.padding = '0';
              item.style.margin = '0';
              item.style.overflow = 'hidden';
            });
          }, 400);
        }
      }, 1000);
    } catch (err) {
      btnElement.textContent = 'Error';
      btnElement.style.background = '#dc2626';
      setTimeout(() => {
        btnElement.textContent = 'Accept';
        btnElement.style.background = '';
        btnElement.disabled = false;
      }, 2000);
      console.error('Accept pickup error:', err);
    }
  };

  initDashboard();

  /* ---------- Food form submission (REAL API) ---------- */
  const foodForm = document.getElementById('foodForm');
  if (foodForm) {
    foodForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = foodForm.querySelector('button[type="submit"]');
      const originalHTML = btn.innerHTML;
      btn.innerHTML = '📤 Publishing...';
      btn.style.opacity = '0.7';
      btn.disabled = true;

      try {
        const foodName = document.getElementById('foodName').value || 'Surplus Food';
        const quantity = document.getElementById('quantity').value || 1;
        const bestBefore = document.getElementById('expiry').value || '18:00';
        const pickupAddress = document.getElementById('pickupAddr').value || '';
        const notes = document.getElementById('notes').value || '';

        const donationData = {
          foodName,
          quantity: parseInt(quantity, 10),
          bestBefore,
          pickupAddress,
          notes,
          location: window.currentDonorLocation
            ? { lat: window.currentDonorLocation[0], lng: window.currentDonorLocation[1] }
            : { lat: 28.4595, lng: 77.0266 }
        };

        const result = await DonationsAPI.create(donationData);

        btn.innerHTML = '✓ Listing Published!';
        btn.style.background = 'var(--emerald-700)';
        btn.style.opacity = '1';

        setTimeout(() => {
          btn.innerHTML = originalHTML;
          btn.style.background = '';
          btn.disabled = false;
          foodForm.reset();

          // Reload donor data to show the new listing
          const user = Auth.getUser();
          if (user) loadDonorData(user);
        }, 2500);
      } catch (err) {
        btn.innerHTML = '❌ Failed — Try Again';
        btn.style.background = '#dc2626';
        btn.style.opacity = '1';
        console.error('Create donation error:', err);
        setTimeout(() => {
          btn.innerHTML = originalHTML;
          btn.style.background = '';
          btn.disabled = false;
        }, 2500);
      }
    });
  }

  /* ---------- Request form submission (REAL API) ---------- */
  const requestForm = document.getElementById('requestForm');
  if (requestForm) {
    requestForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = requestForm.querySelector('button[type="submit"]');
      const originalHTML = btn.innerHTML;
      btn.innerHTML = '📤 Submitting...';
      btn.style.opacity = '0.7';
      btn.disabled = true;

      try {
        const reqType = document.getElementById('reqType') ? document.getElementById('reqType').value : 'cooked';
        const reqQty = document.getElementById('reqQty') ? document.getElementById('reqQty').value : 50;
        const reqUrgency = document.getElementById('reqUrgency') ? document.getElementById('reqUrgency').value : 'medium';
        const reqDetails = document.getElementById('reqDetails') ? document.getElementById('reqDetails').value : '';
        const deliveryAddr = document.getElementById('deliveryAddr') ? document.getElementById('deliveryAddr').value : '';

        const requestData = {
          type: reqType,
          quantity: parseInt(reqQty, 10),
          urgency: reqUrgency,
          details: reqDetails,
          deliveryAddress: deliveryAddr
        };

        await RequestsAPI.create(requestData);

        btn.innerHTML = '✓ Request Submitted!';
        btn.style.background = 'var(--emerald-700)';
        btn.style.opacity = '1';

        setTimeout(() => {
          btn.innerHTML = originalHTML;
          btn.style.background = '';
          btn.disabled = false;
          requestForm.reset();

          // Reload NGO data
          const user = Auth.getUser();
          if (user) loadNgoData(user);
        }, 2500);
      } catch (err) {
        btn.innerHTML = '❌ Failed — Try Again';
        btn.style.background = '#dc2626';
        btn.style.opacity = '1';
        console.error('Create request error:', err);
        setTimeout(() => {
          btn.innerHTML = originalHTML;
          btn.style.background = '';
          btn.disabled = false;
        }, 2500);
      }
    });
  }

  /* ---------- Photo upload simulation ---------- */
  const photoUpload = document.getElementById('photoUpload');
  if (photoUpload) {
    photoUpload.addEventListener('click', () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            photoUpload.classList.add('has-image');
            photoUpload.innerHTML = `<img src="${ev.target.result}" alt="Food preview">`;
          };
          reader.readAsDataURL(file);
        }
      });
      input.click();
    });
  }

  /* =============================================
     NGO Invite & Map Logic
     ============================================= */
  const incomingInvitesSection = document.getElementById('incomingInvitesSection');
  const reviewInviteBtn = document.getElementById('reviewInviteBtn');
  const mapModal = document.getElementById('mapModal');
  const closeMapModal = document.getElementById('closeMapModal');
  const declineInviteBtn = document.getElementById('declineInviteBtn');
  const acceptInviteBtn = document.getElementById('acceptInviteBtn');
  let mapInitialized = false;
  let volunteerMap;

  window.triggerNewInvite = function(foodName, quantity) {
    if(!incomingInvitesSection) return;
    
    document.getElementById('inviteFoodName').textContent = foodName;
    document.getElementById('inviteQuantity').textContent = quantity;
    document.getElementById('modalFoodName').textContent = foodName;
    document.getElementById('modalQuantity').textContent = quantity;

    incomingInvitesSection.style.display = 'block';
    
    incomingInvitesSection.classList.remove('in-view');
    setTimeout(() => incomingInvitesSection.classList.add('in-view'), 50);
  };

  if(reviewInviteBtn && mapModal) {
    reviewInviteBtn.addEventListener('click', () => {
      // Populate modal with latest donation data
      const donation = window._latestDonationForReview;
      if (donation) {
        const modalFoodName = document.getElementById('modalFoodName');
        const modalQuantity = document.getElementById('modalQuantity');
        if (modalFoodName) modalFoodName.textContent = donation.foodName;
        if (modalQuantity) modalQuantity.textContent = donation.quantity;
      }
      mapModal.classList.add('active');
      initMap();
    });
  }

  function closeModal() {
    if (mapModal) mapModal.classList.remove('active');
  }
  
  if(closeMapModal) closeMapModal.addEventListener('click', closeModal);
  if(declineInviteBtn) declineInviteBtn.addEventListener('click', () => {
    closeModal();
    if(incomingInvitesSection) incomingInvitesSection.style.display = 'none';
  });

  if(acceptInviteBtn) {
    acceptInviteBtn.addEventListener('click', async () => {
      const originalHtml = acceptInviteBtn.innerHTML;
      acceptInviteBtn.innerHTML = 'Deploying Volunteer... 🛵';
      acceptInviteBtn.style.background = 'var(--emerald-700)';

      // Try to accept via API
      const donation = window._latestDonationForReview;
      if (donation) {
        try {
          await DonationsAPI.updateStatus(donation._id, 'matched');
        } catch (err) {
          console.warn('Could not update donation status:', err);
        }
      }
      
      setTimeout(() => {
        acceptInviteBtn.innerHTML = '✓ Accepted! Partner Dispatched';
        setTimeout(() => {
          closeModal();
          acceptInviteBtn.innerHTML = originalHtml;
          acceptInviteBtn.style.background = '';
          
          if(incomingInvitesSection) {
             const inviteItem = document.getElementById('newDonationInvite');
             if(inviteItem) {
               inviteItem.innerHTML = `<div style="text-align:center; width:100%; padding: 20px;">
                 <div style="font-size:32px; margin-bottom:10px;">🎉</div>
                 <h4 class="text-gradient">Donation Accepted!</h4>
                 <p style="color:var(--color-text-muted); font-size:14px; margin-top:4px;">A volunteer is navigating to the donor.</p>
               </div>`;
               setTimeout(() => {
                 incomingInvitesSection.style.display = 'none';
               }, 3000);
             }
          }
        }, 1500);
      }, 1500);
    });
  }

  function initMap() {
    if(mapInitialized || !document.getElementById('volunteerMap')) return;
    
    setTimeout(() => {
      if(volunteerMap) volunteerMap.invalidateSize();
    }, 200);

    const donation = window._latestDonationForReview;
    const donorLocation = donation && donation.location
      ? [donation.location.lat, donation.location.lng]
      : (window.currentDonorLocation || [28.4595, 77.0266]);
    const ngoLocation = [28.4700, 77.0400];
    
    volunteerMap = L.map('volunteerMap', {
      zoomControl: false,
      attributionControl: false
    }).setView(donorLocation, 14);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19
    }).addTo(volunteerMap);

    const donorIcon = L.divIcon({
      className: 'custom-div-icon',
      html: `<div class="donor-marker">🏢</div>`,
      iconSize: [40, 40],
      iconAnchor: [20, 20]
    });
    L.marker(donorLocation, {icon: donorIcon}).addTo(volunteerMap);

    const ngoIcon = L.divIcon({
      className: 'custom-div-icon',
      html: `<div class="donor-marker" style="background:var(--emerald-600)">🏛️</div>`,
      iconSize: [40, 40],
      iconAnchor: [20, 20]
    });
    L.marker(ngoLocation, {icon: ngoIcon}).addTo(volunteerMap);

    const routeLine = L.polyline([donorLocation, ngoLocation], {
      color: 'var(--emerald-500)',
      weight: 4,
      opacity: 0.6,
      dashArray: '10, 10',
      lineCap: 'round'
    }).addTo(volunteerMap);

    const distanceMeter = (volunteerMap.distance(donorLocation, ngoLocation) / 1000).toFixed(1);
    const infoOverlay = document.createElement('div');
    infoOverlay.className = 'route-info-overlay';
    infoOverlay.innerHTML = `📍 Distance: ${distanceMeter} km • <span class="text-emerald">Fast Route Active</span>`;
    document.getElementById('volunteerMap').appendChild(infoOverlay);

    const volunteers = [
      { pos: [28.4625, 77.0210], icon: '🛵', name: 'Rahul Sharma' },
      { pos: [28.4560, 77.0300], icon: '🚲', name: 'Sara Khan' },
      { pos: [28.4600, 77.0350], icon: '🚗', name: 'Amit Jain' }
    ];

    volunteers.forEach((vol, idx) => {
      const volIcon = L.divIcon({
        className: 'custom-div-icon',
        html: `<div class="volunteer-marker" style="animation-delay: ${idx * 0.2}s; cursor: pointer;" title="Select ${vol.name}">${vol.icon}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });
      const marker = L.marker(vol.pos, {icon: volIcon}).addTo(volunteerMap);
      
      marker.on('click', () => {
        const acceptBtn = document.getElementById('acceptInviteBtn');
        if (acceptBtn) {
          acceptBtn.innerHTML = `Deploy ${vol.name} ${vol.icon}`;
          acceptBtn.style.transform = 'scale(1.05)';
          setTimeout(() => acceptBtn.style.transform = 'scale(1)', 200);
        }
      });
    });

    mapInitialized = true;
  }

  /* =============================================
     Address Picker Logic
     ============================================= */
  const pickerModal = document.getElementById('pickerModal');
  const openPickerBtn = document.getElementById('openPickerBtn');
  const closePickerModal = document.getElementById('closePickerModal');
  const confirmAddressBtn = document.getElementById('confirmAddressBtn');
  const selectedAddressText = document.getElementById('selectedAddressText');
  const pickupAddrInput = document.getElementById('pickupAddr');
  
  let pickerMap;
  let pickerMarker;

  if (openPickerBtn) {
    openPickerBtn.addEventListener('click', () => {
      pickerModal.classList.add('active');
      initPickerMap();
    });
  }

  if (closePickerModal) closePickerModal.addEventListener('click', () => pickerModal.classList.remove('active'));

  function initPickerMap() {
    if (pickerMap) {
      setTimeout(() => pickerMap.invalidateSize(), 200);
      return;
    }

    pickerMap = L.map('addressPickerMap', {
      zoomControl: true,
      attributionControl: false
    }).setView([28.4595, 77.0266], 13);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png').addTo(pickerMap);

    pickerMap.on('click', (e) => {
      const { lat, lng } = e.latlng;
      
      if (pickerMarker) {
        pickerMarker.setLatLng(e.latlng);
      } else {
        pickerMarker = L.marker(e.latlng).addTo(pickerMap);
      }

      window.currentDonorLocation = [lat, lng];
      selectedAddressText.textContent = `Selected: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      confirmAddressBtn.disabled = false;
    });
  }

  if (confirmAddressBtn) {
    confirmAddressBtn.addEventListener('click', () => {
      if (window.currentDonorLocation) {
        pickupAddrInput.value = `Location: ${window.currentDonorLocation[0].toFixed(4)}, ${window.currentDonorLocation[1].toFixed(4)}`;
        pickerModal.classList.remove('active');
      }
    });
  }

});

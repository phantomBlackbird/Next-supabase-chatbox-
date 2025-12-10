// Customer session management
export const setCustomerSession = (customerId, customerName) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('customerId', customerId)
    localStorage.setItem('customerName', customerName)
    localStorage.setItem('customerSession', 'active')
  }
}

export const getCustomerSession = () => {
  if (typeof window !== 'undefined') {
    return {
      customerId: localStorage.getItem('customerId'),
      customerName: localStorage.getItem('customerName'),
      isLoggedIn: localStorage.getItem('customerSession') === 'active'
    }
  }
  return { customerId: null, customerName: null, isLoggedIn: false }
}

export const clearCustomerSession = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('customerId')
    localStorage.removeItem('customerName')
    localStorage.removeItem('customerSession')
  }
}

// Admin session management
export const setAdminSession = () => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('adminSession', 'active')
  }
}

export const getAdminSession = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('adminSession') === 'active'
  }
  return false
}

export const clearAdminSession = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('adminSession')
  }
}

import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { usePledgeStore } from '../store/pledgeStore'
import { usePledgeStoreSecond } from '../store/pledgeStoreSecond'
import { useCategoryStore } from '../store/categoryStore'
import { downloadPledgePDF } from '../lib/pdfGenerator'
import Header from '../components/Header'
import AddAmountModal from '../components/AddAmountModal'
import ReturnModal from '../components/ReturnModal'
import AdditionalAmountReturnModal from '../components/AdditionalAmountReturnModal'
import OwnerRepledgeModal from '../components/OwnerRepledgeModal'
import CloseOwnerRepledgeModal from '../components/CloseOwnerRepledgeModal'
import EditOwnerRepledgeModal from '../components/EditOwnerRepledgeModal'
import DateInput from '../components/DateInput'
import { 
  Download, XCircle, MapPin, User, Scale, Calendar, 
  Wallet, FileText, Plus, UserPlus, Percent, History,
  Edit2, ChevronDown, ChevronUp, Gem, Clock, RefreshCw, Link, ArrowRight, Landmark, X
} from 'lucide-react'

export default function PledgeDetails() {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { activeCategory } = useCategoryStore()
  
  const [showCloseModal, setShowCloseModal] = useState(false)
  const [showJustCloseModal, setShowJustCloseModal] = useState(false)
  const [showAddAmountModal, setShowAddAmountModal] = useState(false)
  const [showReturnModal, setShowReturnModal] = useState(false)
  const [showAdditionalReturnModal, setShowAdditionalReturnModal] = useState(false)
  const [showOwnerRepledgeModal, setShowOwnerRepledgeModal] = useState(false)
  const [showCloseOwnerRepledgeModal, setShowCloseOwnerRepledgeModal] = useState(false)
  const [showEditOwnerRepledgeModal, setShowEditOwnerRepledgeModal] = useState(false)
  const [selectedOwnerRepledge, setSelectedOwnerRepledge] = useState(null)
  const [showAmountHistory, setShowAmountHistory] = useState(true)
  const [showOwnerRepledgeHistory, setShowOwnerRepledgeHistory] = useState(true)
  const [canceledDate, setCanceledDate] = useState(new Date().toISOString().split('T')[0])
  const [returnPledgeNo, setReturnPledgeNo] = useState('')
  const [returnAmount, setReturnAmount] = useState('')
  const [isReturning, setIsReturning] = useState(false)

  // Use appropriate store based on category
  const storeFirst = usePledgeStore()
  const storeSecond = usePledgeStoreSecond()
  const store = activeCategory === 'FIRST' ? storeFirst : storeSecond

  const { 
    currentPledge, 
    isLoading, 
    fetchPledgeById, 
    closePledge, 
    addAmount,
    createPledge,
    updatePledge,
    createRepledge,
    createAdditionalAmountRepledge,
    createOwnerRepledge,
    closeOwnerRepledge,
    updateOwnerRepledge,
    clearCurrentPledge 
  } = store

  useEffect(() => {
    if (id) fetchPledgeById(id)
    return () => clearCurrentPledge()
  }, [id, fetchPledgeById, clearCurrentPledge])

  const handleDownloadPDF = async () => {
    if (!currentPledge) return
    try {
      if (await downloadPledgePDF(currentPledge, i18n.language)) toast.success(t('messages.pdfDownloaded'))
    } catch (error) {
      console.error('PDF error:', error)
      toast.error(t('export.error'))
    }
  }

  const handleClosePledge = async () => {
    if (!returnPledgeNo.trim() || !returnAmount) {
      toast.error('Please enter pledge number and amount')
      return
    }
    
    setIsReturning(true)
    try {
      // 1. Create new pledge with same customer details but new pledge number
      const newPledgeData = {
        pledge_no: returnPledgeNo,
        date: canceledDate,
        customer_name: currentPledge.customer_name,
        place: currentPledge.place || '',
        phone_number: currentPledge.phone_number || '',
        initialAmount: parseFloat(returnAmount),
        jewels_details: currentPledge.jewels_details || '',
        no_of_items: currentPledge.no_of_items || 1,
        gross_weight: parseFloat(currentPledge.gross_weight) || 0,
        net_weight: parseFloat(currentPledge.net_weight) || 0,
        interest_rate: parseFloat(currentPledge.interest_rate) || 2,
        jewel_type: currentPledge.jewel_type || 'GOLD',
        parent_pledge_id: id,
        parent_pledge_no: currentPledge.pledge_no
      }
      
      const newPledge = await createPledge(newPledgeData)
      
      // 2. Close the current pledge and link to new pledge
      await closePledge(id, canceledDate, returnPledgeNo)
      
      // 3. Update the old pledge with return_pledge_id
      await updatePledge(id, {
        return_pledge_id: newPledge.id,
        return_pledge_no: returnPledgeNo
      })
      
      toast.success('Pledge returned and new pledge created!')
      setShowCloseModal(false)
      setReturnPledgeNo('')
      setReturnAmount('')
      
      // Navigate to the new pledge
      navigate(`/pledge/${newPledge.id}`)
    } catch (error) {
      toast.error(error.message || 'Failed to return pledge')
    } finally {
      setIsReturning(false)
    }
  }

  // Just close pledge without creating new one
  const handleJustClose = async () => {
    try {
      await closePledge(id, canceledDate, null)
      toast.success('Pledge closed successfully')
      setShowJustCloseModal(false)
      navigate('/pledge')
    } catch (error) {
      toast.error(error.message || 'Failed to close pledge')
    }
  }

  const handleAddAmount = async (amountData) => {
    try {
      await addAmount(id, amountData)
      toast.success(t('messages.amountAdded'))
    } catch (error) {
      toast.error(error.message || t('common.error'))
      throw error
    }
  }

  const handleReturn = async (returnData) => {
    try {
      await createRepledge(id, returnData)
      toast.success(t('messages.repledgeCreated'))
      navigate('/pledge')
    } catch (error) {
      toast.error(error.message || t('common.error'))
      throw error
    }
  }

  const handleAdditionalAmountReturn = async (returnData) => {
    try {
      const result = await createAdditionalAmountRepledge(id, returnData)
      toast.success(t('messages.additionalRepledgeCreated'))
      // Navigate to the new pledge
      navigate(`/pledge/${result.newPledge.id}`)
    } catch (error) {
      toast.error(error.message || t('common.error'))
      throw error
    }
  }

  const handleOwnerRepledge = async (repledgeData) => {
    try {
      await createOwnerRepledge(id, repledgeData)
      toast.success(t('messages.ownerRepledgeCreated'))
    } catch (error) {
      toast.error(error.message || t('common.error'))
      throw error
    }
  }

  const handleCloseOwnerRepledge = async (releaseDate) => {
    try {
      await closeOwnerRepledge(id, selectedOwnerRepledge.id, releaseDate)
      toast.success(t('messages.ownerRepledgeClosed'))
      setSelectedOwnerRepledge(null)
    } catch (error) {
      toast.error(error.message || t('common.error'))
      throw error
    }
  }

  const handleEditOwnerRepledge = async (ownerRepledgeId, updates) => {
    try {
      await updateOwnerRepledge(id, ownerRepledgeId, updates)
      toast.success(t('messages.ownerRepledgeUpdated') || 'Financer pledge updated successfully')
      setSelectedOwnerRepledge(null)
    } catch (error) {
      toast.error(error.message || t('common.error'))
      throw error
    }
  }

  const formatDate = (date) => {
    if (!date) return '-'
    return format(new Date(date), 'dd/MM/yyyy')
  }

  const formatCurrency = (amount) => {
    const num = parseFloat(amount) || 0
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(num)
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'ACTIVE': return 'bg-emerald-50 text-emerald-700 border border-emerald-200'
      case 'CLOSED': return 'bg-red-50 text-red-700 border border-red-200'
      case 'REPLEDGED': return 'bg-orange-50 text-orange-700 border border-orange-200'
      default: return 'bg-gray-100 text-gray-600 border border-gray-200'
    }
  }

  const getStatusLabel = (status) => {
    switch (status) {
      case 'ACTIVE': return t('pledge.active')
      case 'CLOSED': return t('pledge.closed')
      case 'REPLEDGED': return t('pledge.repledged')
      default: return status
    }
  }

  // Check if this pledge is a returned pledge (has parent) or was returned (has return_pledge)
  const isReturnedPledge = currentPledge?.parent_pledge_id || currentPledge?.parent_pledge_no
  const wasReturned = currentPledge?.return_pledge_id || currentPledge?.return_pledge_no

  const getJewelTypeColor = (jewelType) => {
    const isFirst = activeCategory === 'FIRST'
    switch (jewelType) {
      case 'GOLD': return 'bg-amber-50 text-amber-700 border border-amber-200'
      case 'SILVER': return 'bg-slate-50 text-slate-600 border border-slate-200'
      case 'MIXED': return isFirst ? 'bg-blue-50 text-blue-600 border border-blue-200' : 'bg-purple-50 text-purple-600 border border-purple-200'
      default: return 'bg-amber-50 text-amber-700 border border-amber-200'
    }
  }

  const getJewelTypeLabel = (jewelType) => {
    switch (jewelType) {
      case 'GOLD': return t('pledge.gold')
      case 'SILVER': return t('pledge.silver')
      case 'MIXED': return t('pledge.mixed')
      default: return t('pledge.gold')
    }
  }

  const isFirst = activeCategory === 'FIRST'

  if (isLoading || !currentPledge) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isFirst ? 'bg-blue-50' : 'bg-purple-50'}`}>
        <div className={`w-10 h-10 border-3 ${isFirst ? 'border-blue-600' : 'border-purple-600'} border-t-transparent rounded-full animate-spin`}></div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen ${isFirst ? 'bg-blue-50' : 'bg-purple-50'} pb-20`}>
      {/* Custom Header */}
      <div className={`${isFirst ? 'bg-blue-50 border-blue-200/50' : 'bg-purple-50 border-purple-200/50'} border-b`}>
        <div className="px-4 py-4">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => navigate(-1)}
              className="w-9 h-9 rounded-xl bg-slate-50 hover:bg-slate-200 flex items-center justify-center border border-slate-200 transition-colors"
            >
              <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className={`w-10 h-10 ${isFirst ? 'bg-gradient-to-br from-blue-600 to-blue-500 shadow-blue-500/25' : 'bg-gradient-to-br from-purple-600 to-purple-500 shadow-purple-500/25'} rounded-xl flex items-center justify-center shadow-md`}>
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <h1 className="text-lg font-bold text-slate-800">{currentPledge.pledge_no}</h1>
              <p className="text-[11px] text-slate-500">{formatDate(currentPledge.date)}</p>
            </div>
            {/* PDF Button in header */}
            <button 
              onClick={handleDownloadPDF} 
              className="h-10 px-4 bg-slate-50 hover:bg-slate-200 text-slate-700 rounded-xl flex items-center gap-2 font-medium text-sm transition-all active:scale-95 border border-slate-200"
            >
              <Download className="w-4 h-4" />
              <span>PDF</span>
            </button>
            <div className="flex items-center gap-1">
              <span className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                currentPledge.status === 'ACTIVE' ? 'bg-emerald-500 text-white' : 
                currentPledge.status === 'CLOSED' ? 'bg-red-500 text-white' : 'bg-orange-500 text-white'
              }`}>
                {getStatusLabel(currentPledge.status)}
              </span>
              {/* Show Returned badge for closed pledges that were returned */}
              {currentPledge.status === 'CLOSED' && wasReturned && (
                <span className={`px-3 py-1.5 rounded-lg text-xs font-bold ${isFirst ? 'bg-blue-500' : 'bg-purple-500'} text-white`}>
                  {t('pledge.returned')}
                </span>
              )}
              {/* Show Returned badge for active pledges that are a return */}
              {currentPledge.status === 'ACTIVE' && isReturnedPledge && (
                <span className="px-3 py-1.5 rounded-lg text-xs font-bold bg-purple-500 text-white">
                  {t('pledge.returned')}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">

        {/* Customer Details Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-4">
            <div className={`w-8 h-8 ${isFirst ? 'bg-blue-100' : 'bg-purple-100'} rounded-lg flex items-center justify-center`}>
              <User className={`w-4 h-4 ${isFirst ? 'text-blue-600' : 'text-purple-600'}`} />
            </div>
            {t('pledge.customerDetails')}
          </h3>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-[10px] text-slate-400 uppercase font-semibold mb-1">{t('pledge.customerName')}</p>
              <p className="font-bold text-slate-800">{currentPledge.customer_name}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-[10px] text-slate-400 uppercase font-semibold mb-1">{t('pledge.phoneNumber')}</p>
              <p className="font-medium text-slate-700">{currentPledge.phone_number || '-'}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-[10px] text-slate-400 uppercase font-semibold mb-1">{t('pledge.place')}</p>
              <p className="font-medium text-slate-700">{currentPledge.place || '-'}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-[10px] text-slate-400 uppercase font-semibold mb-1">{t('pledge.date')}</p>
              <p className="font-medium text-slate-700">{formatDate(currentPledge.date)}</p>
            </div>
          </div>
        </div>

        {/* Jewels Details Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <div className={`w-8 h-8 ${isFirst ? 'bg-blue-100' : 'bg-purple-100'} rounded-lg flex items-center justify-center`}>
                <Gem className={`w-4 h-4 ${isFirst ? 'text-blue-600' : 'text-purple-600'}`} />
              </div>
              {t('pledge.jewelsDetails')}
            </h3>
            <span className={`px-3 py-1 rounded-lg text-xs font-bold ${getJewelTypeColor(currentPledge.jewel_type)}`}>
              {getJewelTypeLabel(currentPledge.jewel_type)}
            </span>
          </div>
          
          {currentPledge.jewels_details && (
            <p className="text-slate-600 text-sm mb-4 bg-slate-50 rounded-xl p-3">{currentPledge.jewels_details}</p>
          )}
          
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-50 rounded-xl p-3 text-center">
              <p className="text-[10px] text-slate-400 uppercase font-semibold mb-1">{t('pledge.noOfItems')}</p>
              <p className="font-bold text-slate-800 text-lg">{currentPledge.no_of_items || 1}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 text-center">
              <p className="text-[10px] text-slate-400 uppercase font-semibold mb-1">{t('pledge.grossWeight')}</p>
              <p className="font-bold text-slate-800 text-lg">{currentPledge.gross_weight || 0}g</p>
            </div>
            <div className={`${isFirst ? 'bg-blue-50' : 'bg-purple-50'} rounded-xl p-3 text-center`}>
              <p className={`text-[10px] ${isFirst ? 'text-blue-400' : 'text-purple-400'} uppercase font-semibold mb-1`}>{t('pledge.netWeight')}</p>
              <p className={`font-bold ${isFirst ? 'text-blue-600' : 'text-purple-600'} text-lg`}>{currentPledge.net_weight || 0}g</p>
            </div>
          </div>
        </div>

        {/* Amount History Card */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <button 
            onClick={() => setShowAmountHistory(!showAmountHistory)}
            className="w-full p-4 flex justify-between items-center bg-slate-50"
          >
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                <History className="w-4 h-4 text-emerald-600" />
              </div>
              {t('pledge.amountHistory')}
            </h3>
            {showAmountHistory ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
          </button>
          
          {showAmountHistory && currentPledge.amounts && (
            <div className="p-4 space-y-3">
              {currentPledge.breakdown?.map((amt, index) => (
                <div key={amt.id || index} className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                  <div className="flex justify-between items-center mb-3">
                    <span className={`text-xs px-3 py-1 rounded-full font-bold ${
                      amt.amount_type === 'INITIAL' ? 'bg-emerald-500 text-white' : isFirst ? 'bg-blue-500 text-white' : 'bg-purple-500 text-white'
                    }`}>
                      {amt.amount_type === 'INITIAL' ? t('pledge.initial') : t('pledge.additional')}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">{formatDate(amt.date)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="bg-white rounded-lg p-2">
                      <span className="text-slate-400 text-xs">{t('pledge.principal')}</span>
                      <p className="font-bold text-slate-800">{formatCurrency(amt.amount)}</p>
                    </div>
                    <div className="bg-white rounded-lg p-2">
                      <span className="text-slate-400 text-xs">{t('pledge.rate')}</span>
                      <p className={`font-bold ${isFirst ? 'text-blue-600' : 'text-purple-600'}`}>{amt.interest_rate}%</p>
                    </div>
                    <div className="bg-white rounded-lg p-2">
                      <span className="text-slate-400 text-xs">{t('pledge.months')}</span>
                      <p className="font-bold text-slate-800">{amt.months} <span className="text-slate-400 font-normal text-xs">({amt.days}d)</span></p>
                    </div>
                    <div className="bg-emerald-50 rounded-lg p-2">
                      <span className="text-emerald-400 text-xs">{t('pledge.interest')}</span>
                      <p className="font-bold text-emerald-600">+{formatCurrency(amt.interest)}</p>
                    </div>
                  </div>
                  {amt.notes && (
                    <p className="text-xs text-slate-500 mt-3 italic bg-white rounded-lg p-2">{amt.notes}</p>
                  )}
                </div>
              ))}
              

            </div>
          )}
        </div>

        {/* Total Summary Card */}
        <div className={`${isFirst ? 'bg-gradient-to-br from-blue-600 to-blue-500 shadow-blue-500/30' : 'bg-gradient-to-br from-purple-600 to-purple-500 shadow-purple-500/30'} rounded-2xl p-5 text-white shadow-lg`}>
          <h3 className="font-bold text-sm mb-4 flex items-center gap-2">
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
              <Wallet className="w-4 h-4 text-white" />
            </div>
            {t('pledge.summary')}
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center bg-white/10 rounded-xl p-3">
              <span className="text-blue-100">{t('pledge.totalPrincipal')}</span>
              <span className="font-bold text-white text-lg">{formatCurrency(currentPledge.totalPrincipal)}</span>
            </div>
            <div className="flex justify-between items-center bg-white/10 rounded-xl p-3">
              <span className="text-blue-100">{t('pledge.totalInterest')}</span>
              <span className="font-bold text-emerald-300 text-lg">+{formatCurrency(currentPledge.totalInterest)}</span>
            </div>
            <div className="flex justify-between items-center bg-white/20 rounded-xl p-4 mt-2">
              <span className="text-white font-semibold">{t('pledge.grandTotal')}</span>
              <span className="text-2xl font-bold text-white">{formatCurrency(currentPledge.grandTotal)}</span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/20 space-y-1">
            <p className="text-xs text-blue-200 flex items-center gap-1">
              <Percent className="w-3 h-3" />
              {t('pledge.interestCalculatedAt')} {currentPledge.interest_rate || 2}% {t('pledge.perMonth')}
            </p>
            {currentPledge.status === 'CLOSED' && currentPledge.canceled_date && (
              <p className="text-xs text-blue-200 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {t('pledge.calculatedUpTo')}: {formatDate(currentPledge.canceled_date)}
              </p>
            )}
            {currentPledge.status === 'ACTIVE' && (
              <p className="text-xs text-blue-200 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {t('pledge.calculatedUpTo')}: {formatDate(new Date())}
              </p>
            )}
          </div>
        </div>

        {/* Owner Re-Pledge Section */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <button 
            onClick={() => setShowOwnerRepledgeHistory(!showOwnerRepledgeHistory)}
            className={`w-full p-4 flex justify-between items-center ${isFirst ? 'bg-blue-50' : 'bg-purple-50'}`}
          >
            <h3 className={`font-bold ${isFirst ? 'text-blue-800' : 'text-purple-800'} text-sm flex items-center gap-2`}>
              <div className={`w-8 h-8 ${isFirst ? 'bg-blue-100' : 'bg-purple-100'} rounded-lg flex items-center justify-center`}>
                <Landmark className={`w-4 h-4 ${isFirst ? 'text-blue-600' : 'text-purple-600'}`} />
              </div>
              {t('ownerRepledge.sectionTitle')}
            </h3>
            <div className="flex items-center gap-2">
              {/* Show Add button if pledge is active - allows multiple financers */}
              {currentPledge.status === 'ACTIVE' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setShowOwnerRepledgeModal(true)
                  }}
                  className={`px-4 py-2 text-xs ${isFirst ? 'bg-blue-600 hover:bg-blue-700' : 'bg-purple-600 hover:bg-purple-700'} text-white rounded-xl flex items-center gap-1.5 font-bold shadow-sm`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('ownerRepledge.add')}
                </button>
              )}
              {showOwnerRepledgeHistory ? <ChevronUp className={`w-5 h-5 ${isFirst ? 'text-blue-400' : 'text-purple-400'}`} /> : <ChevronDown className={`w-5 h-5 ${isFirst ? 'text-blue-400' : 'text-purple-400'}`} />}
            </div>
          </button>
          
          {showOwnerRepledgeHistory && (
            <div className="p-4 space-y-3">
              {/* Summary for multiple financers */}
              {currentPledge.ownerRepledges && currentPledge.ownerRepledges.filter(or => or.status === 'ACTIVE').length > 0 && (
                <div className={`${isFirst ? 'bg-blue-100 border-blue-200' : 'bg-purple-100 border-purple-200'} rounded-xl p-3 border`}>
                  <div className="flex justify-between items-center">
                    <div>
                      <p className={`text-xs ${isFirst ? 'text-blue-600' : 'text-purple-600'} font-semibold`}>
                        {t('ownerRepledge.activeFinancers') || 'Active Financers'}
                      </p>
                      <p className={`font-bold ${isFirst ? 'text-blue-800' : 'text-purple-800'}`}>
                        {currentPledge.ownerRepledges.filter(or => or.status === 'ACTIVE').length}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-xs ${isFirst ? 'text-blue-600' : 'text-purple-600'} font-semibold`}>
                        {t('ownerRepledge.totalAmount') || 'Total Amount'}
                      </p>
                      <p className={`font-bold ${isFirst ? 'text-blue-800' : 'text-purple-800'}`}>
                        {formatCurrency(currentPledge.ownerRepledges.filter(or => or.status === 'ACTIVE').reduce((sum, or) => sum + (parseFloat(or.amount) || 0), 0))}
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              {currentPledge.ownerRepledges && currentPledge.ownerRepledges.length > 0 ? (
                currentPledge.ownerRepledges.map((or, index) => {
                  return (
                    <div key={or.id || index} className={`rounded-xl p-4 border ${or.status === 'ACTIVE' ? (isFirst ? 'bg-blue-50 border-blue-200' : 'bg-purple-50 border-purple-200') : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <span className="font-bold text-slate-800">{or.financer_name}</span>
                        </div>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${or.status === 'ACTIVE' ? 'bg-blue-500 text-white' : 'bg-slate-400 text-white'}`}>
                          {or.status === 'ACTIVE' ? t('pledge.active') : t('pledge.closed')}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="bg-white rounded-lg p-2">
                          <span className="text-slate-400 text-xs">{t('ownerRepledge.amount')}</span>
                          <p className="font-bold text-slate-800">{formatCurrency(or.amount)}</p>
                        </div>
                        <div className="bg-white rounded-lg p-2">
                          <span className="text-slate-400 text-xs">{t('ownerRepledge.debtDate')}</span>
                          <p className="font-bold text-slate-800">{formatDate(or.debt_date)}</p>
                        </div>
                        {or.release_date && (
                          <div className="bg-white rounded-lg p-2">
                            <span className="text-slate-400 text-xs">{t('ownerRepledge.releaseDate')}</span>
                            <p className="font-bold text-slate-800">{formatDate(or.release_date)}</p>
                          </div>
                        )}
                      </div>
                      {or.notes && (
                        <p className="text-xs text-slate-500 mt-3 italic bg-white rounded-lg p-2">{or.notes}</p>
                      )}
                      {or.status === 'ACTIVE' && (
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={() => {
                              setSelectedOwnerRepledge(or)
                              setShowEditOwnerRepledgeModal(true)
                            }}
                            className={`flex-1 px-4 py-2 text-xs ${isFirst ? 'bg-blue-500 hover:bg-blue-600' : 'bg-purple-500 hover:bg-purple-600'} text-white rounded-xl font-bold flex items-center justify-center gap-1`}
                          >
                            <Edit2 className="w-3 h-3" />
                            {t('pledge.edit') || 'Edit'}
                          </button>
                          <button
                            onClick={() => {
                              setSelectedOwnerRepledge(or)
                              setShowCloseOwnerRepledgeModal(true)
                            }}
                            className="flex-1 px-4 py-2 text-xs bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 font-bold"
                          >
                            {t('ownerRepledge.closeRepledge')}
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })
              ) : (
                <p className="text-sm text-slate-400 text-center py-4">{t('ownerRepledge.noRepledges')}</p>
              )}
            </div>
          )}
        </div>

        {/* Parent Pledge Reference (if this is a re-pledged loan) */}
        {currentPledge.parent_pledge_no && (
          <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-4">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-3">
              <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                <Link className="w-4 h-4 text-emerald-600" />
              </div>
              {t('pledge.parentPledgeReference')}
            </h3>
            <p className="text-sm text-emerald-700 bg-white rounded-xl p-3">
              {t('pledge.continuedFrom')}: <span className="font-bold">{currentPledge.parent_pledge_no}</span>
            </p>
            {currentPledge.parent_pledge_id && (
              <button
                onClick={() => navigate(`/pledge/${currentPledge.parent_pledge_id}`)}
                className="mt-3 text-xs text-emerald-600 hover:text-emerald-700 font-bold"
              >
                {t('pledge.viewParentPledge')} →
              </button>
            )}
          </div>
        )}

        {/* Return Pledge Reference (if this pledge was returned/re-pledged to new pledge) */}
        {currentPledge.return_pledge_no && (
          <div className={`${isFirst ? 'bg-blue-50 border-blue-200' : 'bg-purple-50 border-purple-200'} rounded-2xl border p-4`}>
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-3">
              <div className={`w-8 h-8 ${isFirst ? 'bg-blue-100' : 'bg-purple-100'} rounded-lg flex items-center justify-center`}>
                <ArrowRight className={`w-4 h-4 ${isFirst ? 'text-blue-600' : 'text-purple-600'}`} />
              </div>
              {t('pledge.returnPledgeReference')}
            </h3>
            <p className={`text-sm ${isFirst ? 'text-blue-700' : 'text-purple-700'} bg-white rounded-xl p-3`}>
              {t('pledge.continuedTo')}: <span className="font-bold">{currentPledge.return_pledge_no}</span>
            </p>
            {currentPledge.return_pledge_id && (
              <button
                onClick={() => navigate(`/pledge/${currentPledge.return_pledge_id}`)}
                className={`mt-3 text-xs ${isFirst ? 'text-blue-600 hover:text-blue-700' : 'text-purple-600 hover:text-purple-700'} font-bold`}
              >
                {t('pledge.viewReturnPledge')} →
              </button>
            )}
          </div>
        )}

        {/* Repledge History (if any) */}
        {currentPledge.repledges && currentPledge.repledges.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-4">
              <div className={`w-8 h-8 ${isFirst ? 'bg-blue-100' : 'bg-purple-100'} rounded-lg flex items-center justify-center`}>
                <UserPlus className={`w-4 h-4 ${isFirst ? 'text-blue-600' : 'text-purple-600'}`} />
              </div>
              {t('pledge.repledgeHistory')}
            </h3>
            {currentPledge.repledges.map((repledge, index) => (
              <div key={repledge.id || index} className={`${isFirst ? 'bg-blue-50 border-blue-100' : 'bg-purple-50 border-purple-100'} rounded-xl p-4 mb-3 border`}>
                <div className="flex justify-between items-start mb-3">
                  <span className={`font-bold ${isFirst ? 'text-blue-700' : 'text-purple-700'}`}>{repledge.new_customer_name}</span>
                  <span className="text-xs text-slate-500 font-medium">{formatDate(repledge.date)}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="bg-white rounded-lg p-2">
                    <span className="text-slate-400 text-xs">{t('pledge.amount')}</span>
                    <p className="font-bold text-slate-800">{formatCurrency(repledge.amount)}</p>
                  </div>
                  <div className="bg-white rounded-lg p-2">
                    <span className="text-slate-400 text-xs">{t('pledge.rate')}</span>
                    <p className={`font-bold ${isFirst ? 'text-blue-600' : 'text-purple-600'}`}>{repledge.interest_rate}%</p>
                  </div>
                </div>
                {repledge.notes && (
                  <p className="text-xs text-slate-500 mt-3 italic bg-white rounded-lg p-2">{repledge.notes}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Canceled Date (if closed) */}
        {currentPledge.status === 'CLOSED' && currentPledge.canceled_date && (
          <div className="bg-slate-50 rounded-2xl p-4 flex items-center gap-3 text-slate-600">
            <div className="w-10 h-10 bg-slate-200 rounded-xl flex items-center justify-center">
              <Calendar className="w-5 h-5 text-slate-500" />
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase font-semibold">{t('pledge.closedOn')}</p>
              <p className="font-bold text-slate-700">{formatDate(currentPledge.canceled_date)}</p>
            </div>
          </div>
        )}

        {/* Action Buttons - only for ACTIVE pledges */}
        {currentPledge.status === 'ACTIVE' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <h3 className="font-bold text-slate-800 text-sm mb-4">Actions</h3>
            <div className="flex gap-2">
              <button 
                onClick={() => navigate(`/edit/${id}`)}
                className={`flex-1 h-11 rounded-xl ${isFirst ? 'bg-blue-600 hover:bg-blue-700' : 'bg-purple-600 hover:bg-purple-700'} text-white flex items-center justify-center gap-2 text-sm font-bold transition-all`}
              >
                <Edit2 className="w-4 h-4" />
                Edit
              </button>
              <button 
                onClick={() => setShowCloseModal(true)}
                className="flex-1 h-11 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center gap-2 text-sm font-bold transition-all"
              >
                <RefreshCw className="w-4 h-4" />
                Return
              </button>
              <button
                onClick={() => setShowJustCloseModal(true)}
                className="flex-1 h-11 rounded-xl bg-slate-500 hover:bg-slate-600 text-white flex items-center justify-center gap-2 text-sm font-bold transition-all"
              >
                <XCircle className="w-4 h-4" />
                Close
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Return Pledge Modal - Creates New Pledge */}
      {showCloseModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-5 max-w-md w-full border border-gray-200 relative">
            {/* Close X Button */}
            <button
              onClick={() => {
                setShowCloseModal(false)
                setReturnPledgeNo('')
                setReturnAmount('')
              }}
              className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
            
            <h3 className="text-lg font-bold mb-2 text-gray-900">Return & Create New Pledge</h3>
            <p className="text-gray-600 text-sm mb-4">This will close current pledge and create a new one with the same customer details.</p>
            
            {/* Current Pledge Info */}
            <div className={`${isFirst ? 'bg-blue-50' : 'bg-purple-50'} rounded-lg p-3 mb-4 text-sm`}>
              <p className={`font-medium ${isFirst ? 'text-blue-800' : 'text-purple-800'}`}>Current: {currentPledge?.pledge_no}</p>
              <p className={`${isFirst ? 'text-blue-600' : 'text-purple-600'}`}>Customer: {currentPledge?.customer_name}</p>
            </div>
            
            {/* New Pledge Number */}
            <div className="mb-4">
              <label className="text-sm font-medium text-gray-700 mb-1 block">New Pledge No *</label>
              <input
                type="text"
                value={returnPledgeNo}
                onChange={(e) => setReturnPledgeNo(e.target.value)}
                placeholder="Enter new pledge number"
                className={`w-full h-10 px-3 bg-white border border-gray-200 rounded-lg text-gray-900 ${isFirst ? 'focus:border-blue-600 focus:ring-blue-600' : 'focus:border-purple-600 focus:ring-purple-600'} focus:ring-1 outline-none`}
              />
            </div>

            {/* New Loan Amount */}
            <div className="mb-4">
              <label className="text-sm font-medium text-gray-700 mb-1 block">New Loan Amount (₹) *</label>
              <input
                type="number"
                value={returnAmount}
                onChange={(e) => setReturnAmount(e.target.value)}
                placeholder="Enter loan amount"
                className={`w-full h-10 px-3 bg-white border border-gray-200 rounded-lg text-gray-900 ${isFirst ? 'focus:border-blue-600 focus:ring-blue-600' : 'focus:border-purple-600 focus:ring-purple-600'} focus:ring-1 outline-none`}
              />
            </div>

            {/* Return Date */}
            <div className="mb-4">
              <label className="text-sm font-medium text-gray-700 mb-1 block">Date *</label>
              <DateInput
                value={canceledDate}
                onChange={(e) => setCanceledDate(e.target.value)}
                className={`w-full h-10 px-3 bg-white border border-gray-200 rounded-lg text-gray-900 ${isFirst ? 'focus:border-blue-600 focus:ring-blue-600' : 'focus:border-purple-600 focus:ring-purple-600'} focus:ring-1 outline-none`}
              />
            </div>

            <div className="flex gap-2">
              <button 
                onClick={() => {
                  setShowCloseModal(false)
                  setReturnPledgeNo('')
                  setReturnAmount('')
                }}
                disabled={isReturning}
                className="flex-1 h-10 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 font-medium text-sm transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button 
                onClick={handleClosePledge}
                disabled={!returnPledgeNo.trim() || !returnAmount || isReturning}
                className={`flex-1 h-10 rounded-lg ${isFirst ? 'bg-blue-500 hover:bg-blue-600' : 'bg-purple-500 hover:bg-purple-600'} text-white font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
              >
                {isReturning ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : null}
                Return & Create New
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Just Close Modal (without creating new pledge) */}
      {showJustCloseModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-5 max-w-sm w-full border border-gray-200 relative">
            {/* Close X Button */}
            <button
              onClick={() => setShowJustCloseModal(false)}
              className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
            
            <h3 className="text-lg font-bold mb-2 text-gray-900">Close Pledge</h3>
            <p className="text-gray-600 text-sm mb-4">This will permanently close this pledge without creating a new one.</p>
            
            {/* Close Date */}
            <div className="mb-4">
              <label className="text-sm font-medium text-gray-700 mb-1 block">Close Date *</label>
              <DateInput
                value={canceledDate}
                onChange={(e) => setCanceledDate(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-gray-200 rounded-lg text-gray-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none"
              />
            </div>

            <div className="flex gap-2">
              <button 
                onClick={() => setShowJustCloseModal(false)}
                className="flex-1 h-10 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 font-medium text-sm transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleJustClose}
                className="flex-1 h-10 rounded-lg bg-red-500 hover:bg-red-600 text-white font-medium text-sm transition-colors"
              >
                Close Pledge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Amount Modal */}
      <AddAmountModal
        isOpen={showAddAmountModal}
        onClose={() => setShowAddAmountModal(false)}
        onSubmit={handleAddAmount}
        defaultInterestRate={currentPledge.interest_rate || 2}
      />

      {/* Return Modal */}
      <ReturnModal
        isOpen={showReturnModal}
        onClose={() => setShowReturnModal(false)}
        onSubmit={handleReturn}
        pledge={currentPledge}
        defaultInterestRate={currentPledge.interest_rate || 2}
      />

      {/* Additional Amount Return Modal */}
      <AdditionalAmountReturnModal
        isOpen={showAdditionalReturnModal}
        onClose={() => setShowAdditionalReturnModal(false)}
        onSubmit={handleAdditionalAmountReturn}
        pledge={currentPledge}
        defaultInterestRate={currentPledge.interest_rate || 2}
      />

      {/* Owner Re-Pledge Modal */}
      <OwnerRepledgeModal
        isOpen={showOwnerRepledgeModal}
        onClose={() => setShowOwnerRepledgeModal(false)}
        onSubmit={handleOwnerRepledge}
        pledge={currentPledge}
      />

      {/* Close Owner Re-Pledge Modal */}
      <CloseOwnerRepledgeModal
        isOpen={showCloseOwnerRepledgeModal}
        onClose={() => {
          setShowCloseOwnerRepledgeModal(false)
          setSelectedOwnerRepledge(null)
        }}
        onSubmit={handleCloseOwnerRepledge}
        ownerRepledge={selectedOwnerRepledge}
      />

      {/* Edit Owner Re-Pledge Modal */}
      <EditOwnerRepledgeModal
        isOpen={showEditOwnerRepledgeModal}
        onClose={() => {
          setShowEditOwnerRepledgeModal(false)
          setSelectedOwnerRepledge(null)
        }}
        onSubmit={handleEditOwnerRepledge}
        ownerRepledge={selectedOwnerRepledge}
      />
    </div>
  )
}





















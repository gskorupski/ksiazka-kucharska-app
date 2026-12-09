import {
  Search as LSearch, Plus as LPlus, Minus as LMinus, Camera as LCamera, ChevronLeft as LChevronLeft, Menu as LMenu,
  Clock as LClock, Users as LUsers, Heart as LHeart, Pencil as LPencil, Trash2 as LTrash2,
  Check as LCheck, Sparkles as LSparkles, X as LX, RefreshCw as LRefreshCw, LogOut as LLogOut,
  FileSpreadsheet as LFileSpreadsheet, Folder as LFolder, ChevronRight as LChevronRight, Save as LSave, Printer as LPrinter, ChefHat as LChefHat, ListChecks as LListChecks,
  Download as LDownload, Play as LPlay, Pause as LPause, Timer as LTimer,
} from 'lucide-react'

// Ikony Lucide z domyślnym rozmiarem 22, ukryte dla czytników ekranu (props nadpisują).
const wrap = (Cmp) => {
  const Wrapped = (props) => <Cmp size={22} strokeWidth={2} aria-hidden="true" {...props} />
  Wrapped.displayName = Cmp.displayName || 'Icon'
  return Wrapped
}

export const Search = wrap(LSearch)
export const Plus = wrap(LPlus)
export const Minus = wrap(LMinus)
export const Camera = wrap(LCamera)
export const ChevronLeft = wrap(LChevronLeft)
export const Menu = wrap(LMenu)
export const Clock = wrap(LClock)
export const Users = wrap(LUsers)
export const Heart = wrap(LHeart)
export const Pencil = wrap(LPencil)
export const Trash2 = wrap(LTrash2)
export const Check = wrap(LCheck)
export const Sparkles = wrap(LSparkles)
export const X = wrap(LX)
export const RefreshCw = wrap(LRefreshCw)
export const LogOut = wrap(LLogOut)
export const FileSpreadsheet = wrap(LFileSpreadsheet)
export const Folder = wrap(LFolder)
export const ChevronRight = wrap(LChevronRight)
export const Save = wrap(LSave)
export const Printer = wrap(LPrinter)
export const ChefHat = wrap(LChefHat)
export const ListChecks = wrap(LListChecks)
export const Play = wrap(LPlay)
export const Pause = wrap(LPause)
export const Timer = wrap(LTimer)
export const Download = wrap(LDownload)

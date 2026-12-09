import { login, logout, getInfo, getCurrentTenant, switchTenant } from '@/api/login'
import { getToken, setToken, removeToken } from '@/utils/auth'
import { clearMessageReminderAutoOpenFlag } from '@/utils/messageReminderAutoOpen'
import Cookies from 'js-cookie'

const user = {
  state: {
    token: getToken(),
    name: '',
    nickName: '',
    userId: '',
    avatar: '',
    roles: [],
    permissions: [],
    // 租户信息（与设备前端一致）：登录/ getInfo 带回，供请求头 X-Tenant-Id 与租户数据隔离
    tenant: null,
    tenantSyncedAt: 0,
    /** 耗材 sys_user_post 岗位/工作组 ID 列表（与 getInfo 同步，管理员维护后需 GetInfo 刷新） */
    postIds: [],
    /** 是否机构管理员（super 账号） */
    tenantSuper: false,
    /**
     * 消息提醒侧边菜单权限 keys：warehouse / department / data
     * null=从未配置（视为全部可见）；[]=明确无权限
     */
    messageReminderKeys: null,
    /** 登录后自动弹窗的消息提醒 keys；null=未配置；[]=不弹窗 */
    messageReminderPopupKeys: null,
    /**
     * 首页设置 keys：simple=默认 / full=完整 / purchase|warehouse|department=角色首页
     * null=从未配置（默认完整）；[]=未单独授权（默认完整）；有值则仅显示已授权页
     */
    homePageKeys: null,
    /** 默认仓库 ID（业务页下拉默认选中） */
    defaultWarehouseId: null,
    /** 默认科室 ID（业务页下拉默认选中） */
    defaultDepartmentId: null
  },

  mutations: {
    SET_TOKEN: (state, token) => {
      state.token = token
    },
    SET_TENANT: (state, tenant) => {
      state.tenant = tenant
    },
    SET_TENANT_SYNCED_AT: (state, ts) => {
      state.tenantSyncedAt = ts || 0
    },
    SET_NAME: (state, name) => {
      state.name = name
    },
    SET_NICK_NAME: (state, nickName) => {
      state.nickName = nickName
    },
    SET_ID: (state, userId) => {
      state.userId = userId
    },
    SET_AVATAR: (state, avatar) => {
      state.avatar = avatar
    },
    SET_ROLES: (state, roles) => {
      state.roles = roles
    },
    SET_PERMISSIONS: (state, permissions) => {
      state.permissions = permissions
    },
    SET_POST_IDS: (state, postIds) => {
      state.postIds = Array.isArray(postIds) ? postIds : []
    },
    SET_TENANT_SUPER: (state, tenantSuper) => {
      state.tenantSuper = !!tenantSuper
    },
    SET_MESSAGE_REMINDER_KEYS: (state, keys) => {
      if (keys == null) {
        state.messageReminderKeys = null
      } else if (Array.isArray(keys)) {
        state.messageReminderKeys = keys.slice()
      } else {
        state.messageReminderKeys = []
      }
    },
    SET_MESSAGE_REMINDER_POPUP_KEYS: (state, keys) => {
      if (keys == null) {
        state.messageReminderPopupKeys = null
      } else if (Array.isArray(keys)) {
        state.messageReminderPopupKeys = keys.slice()
      } else {
        state.messageReminderPopupKeys = []
      }
    },
    SET_HOME_PAGE_KEYS: (state, keys) => {
      if (keys == null) {
        state.homePageKeys = null
      } else if (Array.isArray(keys)) {
        state.homePageKeys = keys.slice()
      } else {
        state.homePageKeys = []
      }
    },
    SET_DEFAULT_WAREHOUSE_ID: (state, id) => {
      state.defaultWarehouseId = id != null && id !== '' ? id : null
    },
    SET_DEFAULT_DEPARTMENT_ID: (state, id) => {
      state.defaultDepartmentId = id != null && id !== '' ? id : null
    }
  },

  actions: {
    // 登录（耗材前端传 systemType: 'hc'，后端校验 hc_status/hc_planned_disable_time，停用提示「耗材系统已经被停用」）
    Login({ commit }, userInfo) {
      const username = userInfo.username.trim()
      const password = userInfo.password
      const code = userInfo.code
      const uuid = userInfo.uuid
      const customerId = userInfo.customerId
      const systemType = userInfo.systemType != null ? userInfo.systemType : 'hc'
      return new Promise((resolve, reject) => {
        login(username, password, code, uuid, customerId, systemType).then(res => {
          setToken(res.token)
          commit('SET_TOKEN', res.token)
          if (res.tenant) {
            commit('SET_TENANT', res.tenant)
          } else {
            commit('SET_TENANT', null)
          }
          commit('SET_TENANT_SYNCED_AT', Date.now())
          clearMessageReminderAutoOpenFlag()
          resolve()
        }).catch(error => {
          reject(error)
        })
      })
    },

    // 获取用户信息
    GetInfo({ commit, state }) {
      return new Promise((resolve, reject) => {
        getInfo().then(res => {
          const user = res.user
          const avatar = (user.avatar == "" || user.avatar == null) ? require("@/assets/images/profile.jpg") : process.env.VUE_APP_BASE_API + user.avatar;
          if (res.roles && res.roles.length > 0) {
            commit('SET_ROLES', res.roles)
          } else {
            commit('SET_ROLES', ['ROLE_DEFAULT'])
          }
          // 权限与角色解耦：租户/无角色用户按钮权限来自后端 sys_user_menu（须始终写入 store，否则 v-hasPermi 全 false）
          if (res.permissions != null) {
            commit('SET_PERMISSIONS', Array.isArray(res.permissions) ? res.permissions : [...res.permissions])
          }
          commit('SET_NAME', user.userName)
          commit('SET_NICK_NAME', user.nickName || user.userName)
          commit('SET_ID', user.userId)
          commit('SET_AVATAR', avatar)
          if (res.tenant) {
            commit('SET_TENANT', res.tenant)
          } else if (!(state.tenant && state.tenant.customerId)) {
            // 平台管理员 getInfo 可能不带租户：保留登录时已选机构，避免清空后无法解析租户
            commit('SET_TENANT', null)
          }
          commit('SET_TENANT_SYNCED_AT', Date.now())
          commit('SET_POST_IDS', user.postIds != null && Array.isArray(user.postIds) ? user.postIds : [])
          commit('SET_TENANT_SUPER', res.tenantSuper)
          // null=未配置全部可见；数组（含空）=按授权过滤
          if (Object.prototype.hasOwnProperty.call(res, 'messageReminderKeys')) {
            commit('SET_MESSAGE_REMINDER_KEYS', res.messageReminderKeys)
          } else {
            commit('SET_MESSAGE_REMINDER_KEYS', null)
          }
          if (Object.prototype.hasOwnProperty.call(res, 'messageReminderPopupKeys')) {
            commit('SET_MESSAGE_REMINDER_POPUP_KEYS', res.messageReminderPopupKeys)
          } else {
            commit('SET_MESSAGE_REMINDER_POPUP_KEYS', null)
          }
          if (Object.prototype.hasOwnProperty.call(res, 'homePageKeys')) {
            commit('SET_HOME_PAGE_KEYS', res.homePageKeys)
          } else {
            commit('SET_HOME_PAGE_KEYS', null)
          }
          commit('SET_DEFAULT_WAREHOUSE_ID', user && user.defaultWarehouseId != null ? user.defaultWarehouseId : null)
          commit('SET_DEFAULT_DEPARTMENT_ID', user && user.defaultDepartmentId != null ? user.defaultDepartmentId : null)
          resolve(res)
        }).catch(error => {
          reject(error)
        })
      })
    },

    // 退出系统
    LogOut({ commit, state }) {
      return new Promise((resolve, reject) => {
        logout(state.token).then(() => {
          commit('SET_TOKEN', '')
          commit('SET_ROLES', [])
          commit('SET_PERMISSIONS', [])
          commit('SET_TENANT', null)
          commit('SET_TENANT_SYNCED_AT', 0)
          commit('SET_POST_IDS', [])
          commit('SET_TENANT_SUPER', false)
          commit('SET_MESSAGE_REMINDER_KEYS', null)
          commit('SET_MESSAGE_REMINDER_POPUP_KEYS', null)
          commit('SET_HOME_PAGE_KEYS', null)
          clearMessageReminderAutoOpenFlag()
          removeToken()
          resolve()
        }).catch(error => {
          reject(error)
        })
      })
    },

    // 前端 登出
    FedLogOut({ commit }) {
      return new Promise(resolve => {
        commit('SET_TOKEN', '')
        commit('SET_TENANT', null)
        commit('SET_TENANT_SYNCED_AT', 0)
        commit('SET_MESSAGE_REMINDER_POPUP_KEYS', null)
        commit('SET_HOME_PAGE_KEYS', null)
        clearMessageReminderAutoOpenFlag()
        removeToken()
        resolve()
      })
    },
    RefreshTenant({ commit, state }, force = false) {
      return new Promise((resolve) => {
        if (!state.token) {
          resolve(null)
          return
        }
        const now = Date.now()
        if (!force && state.tenant && state.tenant.customerId && (now - (state.tenantSyncedAt || 0) < 15000)) {
          resolve(state.tenant)
          return
        }
        getCurrentTenant().then(res => {
          if (res && res.tenant) {
            commit('SET_TENANT', res.tenant)
            resolve(res.tenant)
            commit('SET_TENANT_SYNCED_AT', Date.now())
            return
          }
          // 平台管理员无绑定 customerId：用登录记住的机构 Cookie 兜底，避免请求无 X-Tenant-Id
          const cookieCid = Cookies.get('customerId')
          if (cookieCid && !(state.tenant && state.tenant.customerId)) {
            const fallback = { customerId: cookieCid }
            commit('SET_TENANT', fallback)
            commit('SET_TENANT_SYNCED_AT', Date.now())
            resolve(fallback)
            return
          }
          commit('SET_TENANT_SYNCED_AT', Date.now())
          resolve(state.tenant || null)
        }).catch(() => {
          const cookieCid = Cookies.get('customerId')
          if (cookieCid && !(state.tenant && state.tenant.customerId)) {
            const fallback = { customerId: cookieCid }
            commit('SET_TENANT', fallback)
            commit('SET_TENANT_SYNCED_AT', Date.now())
            resolve(fallback)
            return
          }
          resolve(null)
        })
      })
    },

    /** 平台管理员 → 目标租户机构管理员 aspt_01 */
    SwitchTenant({ commit }, { customerId, systemType }) {
      return new Promise((resolve, reject) => {
        if (!customerId) {
          reject(new Error('请选择租户'))
          return
        }
        switchTenant(customerId, systemType || 'hc').then(res => {
          setToken(res.token)
          commit('SET_TOKEN', res.token)
          if (res.tenant) {
            commit('SET_TENANT', res.tenant)
          } else {
            commit('SET_TENANT', { customerId })
          }
          commit('SET_TENANT_SYNCED_AT', Date.now())
          Cookies.set('customerId', customerId, { expires: 30 })
          clearMessageReminderAutoOpenFlag()
          // 强制下次走 GetInfo 重建角色/路由
          commit('SET_ROLES', [])
          resolve(res)
        }).catch(err => {
          reject(err)
        })
      })
    },
  }
}

export default user

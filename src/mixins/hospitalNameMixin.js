/**
 * 打印表头组织机构名称 Mixin
 * 取参数 sys.hospital.name（展示名「组织机构名称」；后端按当前登录机构映射）
 */
import { getConfigKey, listConfig } from '@/api/system/config'

const HOSPITAL_NAME_CACHE_KEY = 'org_name_cache_v2'
const HOSPITAL_NAME_CACHE_TIME_KEY = 'org_name_cache_time_v2'
const CACHE_EXPIRE_TIME = 24 * 60 * 60 * 1000
const CONFIG_KEY = 'sys.hospital.name'

export default {
  data() {
    return {
      hospitalName: '',
      hospitalNameLoading: false,
      hospitalNamePromise: null
    }
  },
  created() {
    this.getHospitalName()
  },
  watch: {
    row: {
      handler() {
        if (this.row && !this.hospitalName && !this.hospitalNameLoading) {
          this.getHospitalName()
        }
      },
      immediate: true
    }
  },
  methods: {
    getHospitalNameFromCache() {
      try {
        const cachedName = localStorage.getItem(HOSPITAL_NAME_CACHE_KEY)
        const cacheTime = localStorage.getItem(HOSPITAL_NAME_CACHE_TIME_KEY)
        if (cachedName && cacheTime) {
          const now = Date.now()
          const cachedAt = parseInt(cacheTime, 10)
          if (now - cachedAt < CACHE_EXPIRE_TIME) {
            return cachedName
          }
        }
      } catch (e) {
        console.error('读取组织机构名称缓存失败:', e)
      }
      return null
    },

    saveHospitalNameToCache(name) {
      try {
        localStorage.setItem(HOSPITAL_NAME_CACHE_KEY, name)
        localStorage.setItem(HOSPITAL_NAME_CACHE_TIME_KEY, Date.now().toString())
      } catch (e) {
        console.error('保存组织机构名称缓存失败:', e)
      }
    },

    pickNameFromConfigResponse(res) {
      if (res == null) return ''
      const v = res.msg != null ? res.msg : res.data
      return v != null && String(v).trim() !== '' ? String(v).trim() : ''
    },

    pickNameFromConfigList(configList) {
      if (!configList || !configList.length) return ''
      const hit = configList.find(item => {
        const key = item.configKey || item.config_key || ''
        const name = item.configName || item.config_name || ''
        return key === CONFIG_KEY
          || name === '组织机构名称'
          || name === '医院名称'
          || name.includes('组织机构名称')
          || name.includes('医院名称')
      })
      if (!hit) return ''
      const v = hit.configValue || hit.config_value || ''
      return v != null && String(v).trim() !== '' ? String(v).trim() : ''
    },

    getHospitalName() {
      if (this.hospitalNameLoading && this.hospitalNamePromise) {
        return this.hospitalNamePromise
      }

      const cachedName = this.getHospitalNameFromCache()
      if (cachedName) {
        this.hospitalName = cachedName
        return Promise.resolve(cachedName)
      }

      if (this.hospitalName) {
        return Promise.resolve(this.hospitalName)
      }

      this.hospitalNameLoading = true

      this.hospitalNamePromise = getConfigKey(CONFIG_KEY).then(res => {
        let name = this.pickNameFromConfigResponse(res)
        if (name) {
          this.hospitalName = name
          this.saveHospitalNameToCache(name)
          return name
        }
        // 兜底：参数列表（后端列表接口也会把 sys.hospital.name 映射为当前机构名）
        return listConfig({ configKey: CONFIG_KEY }).then(response => {
          let configList = []
          if (response && response.rows) {
            configList = response.rows
          } else if (Array.isArray(response)) {
            configList = response
          } else if (response && response.data && response.data.rows) {
            configList = response.data.rows
          }
          name = this.pickNameFromConfigList(configList)
          this.hospitalName = name
          if (name) {
            this.saveHospitalNameToCache(name)
          }
          return name
        })
      }).catch(error => {
        console.error('获取组织机构名称失败:', error)
        this.hospitalName = ''
        return ''
      }).finally(() => {
        this.hospitalNameLoading = false
        this.hospitalNamePromise = null
      })

      return this.hospitalNamePromise
    },

    ensureHospitalNameLoaded() {
      if (this.hospitalName) {
        return Promise.resolve(this.hospitalName)
      }
      return this.getHospitalName()
    }
  }
}

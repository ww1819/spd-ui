<template>
  <el-autocomplete
    v-if="allowKeywordBlur"
    ref="supplierAutocomplete"
    v-model="displayText"
    class="select-supplier-autocomplete"
    popper-class="select-dropdown--multiline"
    :fetch-suggestions="fetchSuggestions"
    :placeholder="placeholder"
    :disabled="value2"
    :trigger-on-focus="false"
    clearable
    @select="handleAutocompleteSelect"
    @clear="handleAutocompleteClear"
    @input="handleAutocompleteInput"
  >
    <template slot-scope="{ item }">
      <span class="select-option-label-wrap">{{ item.name }}</span>
    </template>
  </el-autocomplete>
  <el-select
    v-else
    ref="supplierSelect"
    v-model="supplier"
    popper-class="select-dropdown--multiline"
    filterable
    :filter-method="filterMethod"
    clearable
    :placeholder="placeholder"
    :disabled="value2"
    :loading="loading"
    no-data-text="无法选择"
    no-match-text="无法选择"
    default-first-option
    @visible-change="onSupplierDropdownVisible"
    @clear="onSupplierClear"
  >
    <el-option
      v-for="item in supplierOptions"
      :key="item.id"
      :label="item.name"
      :value="item.id"
    >
      <span class="select-option-label-wrap">{{ item.name }}</span>
    </el-option>
  </el-select>
</template>

<script>
import { listSupplierAll, listSupplier, getSupplier, listSupplierDeptSafe } from "@/api/foundation/supplier";
import { fetchFinancePickSupplierById } from "@/api/finance/settlementSummary";
import { pinyin } from 'pinyin-pro';
import { isForbiddenError } from "@/utils/requestFallback";

/** 全量供应商列表进程内缓存：表格多行各挂一个 SelectSupplier 时避免重复打 listAll */
let supplierAllListCache;
let supplierAllListInflight;

function getCachedListSupplierAll() {
  if (supplierAllListCache !== undefined) {
    return Promise.resolve(supplierAllListCache);
  }
  if (supplierAllListInflight) {
    return supplierAllListInflight;
  }
  supplierAllListInflight = listSupplierAll()
    .then((response) => {
      supplierAllListCache = response || [];
      supplierAllListInflight = null;
      return supplierAllListCache;
    })
    .catch((e) => {
      supplierAllListInflight = null;
      return Promise.reject(e);
    });
  return supplierAllListInflight;
}

export default {
  props: {
    value: {},
    value2: {},
    placeholder: {
      type: String,
      default: '供应商'
    },
    /** 为 true 时用科室低敏列表 + 财务 pick 详情，避免 foundation:supplier:list/query 权限不足 */
    financePickMode: {
      type: Boolean,
      default: false
    },
    /** 未选中下拉项时保留的模糊检索关键词（与 allowKeywordBlur 配合） */
    keyword: {
      type: String,
      default: ''
    },
    /** 为 true 时：失焦后保留输入文本，可从下拉精确选择或仅关键词模糊检索 */
    allowKeywordBlur: {
      type: Boolean,
      default: false
    },
    /** 为 true 时仅展示启用供应商（入库、耗材字典等选供应商场景） */
    onlyEnabled: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      supplierOptions: [],
      form: {},
      loading: false,
      allSuppliers: [],
      searchTimer: null,
      fallbackToListAll: false,
      lastQuery: '',
      displayText: '',
      selectingFromList: false,
    }
  },
  computed: {
    supplier: {
      get() {
        return this.value;
      },
      set(v) {
        this.$emit('input', v);
      }
    }
  },
  watch: {
    value(val) {
      if (this.allowKeywordBlur) {
        if (val) {
          this.syncDisplayFromSelectedId(val);
        } else if (!this.selectingFromList) {
          this.displayText = this.keyword ? String(this.keyword).trim() : '';
        }
        return;
      }
      this.ensureSelectedOption();
    },
    keyword(val) {
      if (!this.allowKeywordBlur || this.value) {
        return;
      }
      const text = val != null ? String(val).trim() : '';
      this.displayText = text;
    }
  },
  created() {
    if (this.financePickMode) {
      this.loadFinancePickSupplierBase();
      return;
    }
    this.loadAllSuppliers();
    if (this.allowKeywordBlur) {
      if (this.value) {
        this.syncDisplayFromSelectedId(this.value);
      } else if (this.keyword) {
        this.displayText = String(this.keyword).trim();
      }
      return;
    }
    this.loadInitialData();
    this.ensureSelectedOption();
  },
  beforeDestroy() {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
  },
  methods: {
    isSupplierEnabled(item) {
      if (!item) return false;
      const status = item.supplierStatus;
      if (status == null || status === '') return true;
      return String(status) === '1';
    },
    filterEnabledSuppliers(list) {
      const rows = Array.isArray(list) ? list : [];
      if (!this.onlyEnabled) return rows;
      return rows.filter(item => this.isSupplierEnabled(item));
    },
    listQueryParams(extra) {
      const params = { ...(extra || {}) };
      if (this.onlyEnabled) {
        params.onlyEnabled = true;
      }
      return params;
    },
    syncDisplayFromSelectedId(id) {
      if (id == null || id === '') {
        return;
      }
      const hit = (this.supplierOptions || [])
        .concat(this.allSuppliers || [])
        .find(item => String(item.id) === String(id));
      if (hit && hit.name) {
        this.displayText = hit.name;
        return;
      }
      if (this.financePickMode) {
        fetchFinancePickSupplierById(id)
          .then(res => {
            const row = res && res.data ? res.data : null;
            if (row && row.name) {
              this.displayText = row.name;
            }
          })
          .catch(() => {});
        return;
      }
      getSupplier(id)
        .then(response => {
          const row = response && response.data ? response.data : null;
          if (row && row.name) {
            this.displayText = row.name;
          }
        })
        .catch(() => {});
    },
    handleAutocompleteInput(val) {
      if (this.selectingFromList) {
        return;
      }
      this.lastQuery = val || '';
      if (this.value) {
        this.$emit('input', null);
      }
      this.$emit('update:keyword', (val || '').trim());
    },
    handleAutocompleteSelect(item) {
      if (!item || item.id == null) {
        return;
      }
      this.selectingFromList = true;
      this.$emit('input', item.id);
      this.$emit('update:keyword', '');
      this.lastQuery = '';
      this.displayText = item.name || '';
      this.$nextTick(() => {
        this.selectingFromList = false;
      });
    },
    handleAutocompleteClear() {
      this.lastQuery = '';
      this.displayText = '';
      this.$emit('input', null);
      this.$emit('update:keyword', '');
    },
    fetchSuggestions(queryString, cb) {
      if (this.searchTimer) {
        clearTimeout(this.searchTimer);
      }
      const query = queryString != null ? String(queryString).trim() : '';
      this.lastQuery = query;
      if (!query) {
        cb([]);
        return;
      }
      this.loading = true;
      const upperQuery = query.toUpperCase();
      this.searchTimer = setTimeout(() => {
        this.doSearch(query, upperQuery, (list) => {
          cb((list || []).map(item => ({
            ...item,
            value: item.name || ''
          })));
        });
      }, 200);
    },
    ensureSelectedOption() {
      if (this.value == null || this.value === '') return;
      const exists = this.supplierOptions.some(item => String(item.id) === String(this.value));
      if (exists) return;
      if (this.financePickMode) {
        const hit = (this.allSuppliers || []).find(item => item.id === this.value);
        if (hit) {
          this.supplierOptions = [hit, ...this.supplierOptions.filter(i => i.id !== hit.id)];
          return;
        }
        fetchFinancePickSupplierById(this.value)
          .then(res => {
            const row = res && res.data ? res.data : null;
            if (row && row.id != null) {
              this.supplierOptions = [row, ...this.supplierOptions.filter(i => i.id !== row.id)];
            }
          })
          .catch(() => {});
        return;
      }
      getSupplier(this.value).then(response => {
        const row = response && response.data ? response.data : null;
        if (row) {
          this.supplierOptions = [row, ...this.supplierOptions];
        }
      }).catch(() => {});
    },
    loadFinancePickSupplierBase() {
      this.loading = true;
      listSupplierDeptSafe()
        .then(response => {
          const all = response || [];
          this.allSuppliers = all;
          this.supplierOptions = this.optionsWithSelectedOnly();
          if (this.allowKeywordBlur && this.value) {
            this.syncDisplayFromSelectedId(this.value);
          } else {
            this.ensureSelectedOption();
          }
        })
        .catch(() => {
          this.allSuppliers = [];
          this.supplierOptions = [];
        })
        .finally(() => {
          this.loading = false;
        });
    },
    loadAllSuppliers() {
      if (this.financePickMode) {
        return;
      }
      const loader = this.onlyEnabled
        ? () => listSupplierAll(this.listQueryParams())
        : getCachedListSupplierAll;
      loader().then((all) => {
        this.allSuppliers = this.filterEnabledSuppliers(all || []);
        if (!this.allowKeywordBlur && (!this.supplierOptions || this.supplierOptions.length === 0)) {
          this.supplierOptions = this.optionsWithSelectedOnly();
        }
      }).catch(() => {
        this.allSuppliers = [];
      });
    },
    loadInitialData() {
      if (this.financePickMode) {
        return;
      }
      const applyAll = (list) => {
        this.allSuppliers = this.filterEnabledSuppliers(list || []);
        this.supplierOptions = this.optionsWithSelectedOnly();
        this.ensureSelectedOption();
      };
      if (this.allSuppliers.length > 0) {
        this.supplierOptions = this.optionsWithSelectedOnly();
        return;
      }
      this.loading = true;
      getCachedListSupplierAll()
        .then((allResponse) => {
          applyAll(allResponse || []);
        })
        .catch((err) => {
          if (isForbiddenError(err)) {
            this.fallbackToListAll = true;
          }
          listSupplier({
            pageNum: 1,
            pageSize: 100,
            ...this.listQueryParams()
          }).then(response => {
            applyAll(response.rows || []);
          }).catch(() => {
            this.supplierOptions = [];
          });
        })
        .finally(() => {
          this.loading = false;
        });
    },
    getList() {
      this.loading = true;
      getCachedListSupplierAll().then((response) => {
        this.allSuppliers = this.filterEnabledSuppliers(response || []);
        this.supplierOptions = this.optionsWithSelectedOnly();
        this.loading = false;
      }).catch(() => {
        this.loading = false;
      });
    },
    /** 未输入搜索条件时不可选（提示「无法选择」）；输入后再过滤可选 */
    optionsWithSelectedOnly() {
      const all = this.filterEnabledSuppliers(this.allSuppliers || []);
      if (this.value == null || this.value === '') {
        return [];
      }
      const hit = all.find(item => String(item.id) === String(this.value));
      return hit ? [hit] : [];
    },
    onSupplierDropdownVisible(visible) {
      if (!visible || this.allowKeywordBlur) {
        return;
      }
      const showEmptyUntilSearch = () => {
        this.supplierOptions = this.optionsWithSelectedOnly();
        this.ensureSelectedOption();
      };
      if (this.allSuppliers.length > 0) {
        showEmptyUntilSearch();
        return;
      }
      this.loading = true;
      const loader = this.financePickMode
        ? () => listSupplierDeptSafe()
        : (this.onlyEnabled ? () => listSupplierAll(this.listQueryParams()) : getCachedListSupplierAll);
      loader()
        .then((response) => {
          this.allSuppliers = this.filterEnabledSuppliers(response || []);
          showEmptyUntilSearch();
        })
        .catch(() => {
          this.supplierOptions = [];
        })
        .finally(() => {
          this.loading = false;
        });
    },
    onSupplierClear() {
      this.supplierOptions = [];
    },
    filterMethod(query) {
      if (this.searchTimer) {
        clearTimeout(this.searchTimer);
      }
      const text = query != null ? String(query).trim() : '';
      if (!text) {
        this.supplierOptions = this.optionsWithSelectedOnly();
        this.ensureSelectedOption();
        this.loading = false;
        return;
      }
      const upperQuery = text.toUpperCase();
      // 已有全量缓存时本地按名称/编码/首字母过滤，保证点击后输入即可搜
      if ((this.allSuppliers || []).length > 0) {
        this.filterSuppliers(text, upperQuery, []);
        return;
      }
      this.loading = true;
      this.searchTimer = setTimeout(() => {
        this.doSearch(text, upperQuery);
      }, 120);
    },
    remoteMethod(query) {
      this.filterMethod(query);
    },
    doSearch(query, upperQuery, cb) {
      if (this.financePickMode) {
        this.loading = true;
        listSupplierDeptSafe({ name: query })
          .then(response => {
            const rows = response || [];
            this.filterSuppliers(query, upperQuery, rows, cb);
          })
          .catch(() => {
            this.filterSuppliers(query, upperQuery, [], cb);
          });
        return;
      }
      if (this.fallbackToListAll) {
        if (this.allSuppliers.length === 0) {
          getCachedListSupplierAll().then((allResponse) => {
            this.allSuppliers = allResponse || [];
            this.filterSuppliers(query, upperQuery, [], cb);
          }).catch(() => {
            if (cb) {
              cb([]);
            } else {
              this.supplierOptions = [];
            }
            this.loading = false;
          });
        } else {
          this.filterSuppliers(query, upperQuery, [], cb);
        }
        return;
      }
      listSupplier({
        name: query,
        pageNum: 1,
        pageSize: 100,
        ...this.listQueryParams()
      }).then(response => {
        let results = response.rows || [];
        if (results.length === 0 || this.isPinyin(query)) {
          if (this.allSuppliers.length === 0) {
            return getCachedListSupplierAll().then((allResponse) => {
              this.allSuppliers = allResponse || [];
              this.filterSuppliers(query, upperQuery, [], cb);
            });
          }
          this.filterSuppliers(query, upperQuery, [], cb);
        } else {
          this.filterSuppliers(query, upperQuery, results, cb);
        }
      }).catch((err) => {
        if (isForbiddenError(err)) {
          this.fallbackToListAll = true;
        }
        if (this.allSuppliers.length === 0) {
          getCachedListSupplierAll().then((allResponse) => {
            this.allSuppliers = allResponse || [];
            this.filterSuppliers(query, upperQuery, [], cb);
          }).catch(() => {
            if (cb) {
              cb([]);
            } else {
              this.supplierOptions = [];
            }
            this.loading = false;
          });
        } else {
          this.filterSuppliers(query, upperQuery, [], cb);
        }
      });
    },
    isPinyin(str) {
      return /^[a-zA-Z]+$/.test(str);
    },
    filterSuppliers(query, upperQuery, backendResults = [], cb) {
      const searchList = backendResults.length > 0 ? backendResults : this.allSuppliers;
      const filtered = searchList.filter(item => {
        if (!item.name) return false;
        const name = item.name;
        const nameUpper = name.toUpperCase();
        const code = item.code || '';
        const referredCode = item.referredCode || '';
        if (name.includes(query) || nameUpper.includes(upperQuery) || code.toUpperCase().includes(upperQuery) || referredCode.toUpperCase().includes(upperQuery)) {
          return true;
        }
        if (this.isPinyin(query)) {
          const pinyinInitials = this.getPinyinInitials(name);
          if (pinyinInitials.includes(upperQuery)) {
            return true;
          }
        }
        return false;
      });
      if (typeof cb === 'function') {
        cb(this.filterEnabledSuppliers(filtered));
      } else {
        this.supplierOptions = this.filterEnabledSuppliers(filtered);
      }
      this.loading = false;
    },
    getPinyinInitials(str) {
      try {
        return pinyin(str, {
          pattern: 'first',
          toneType: 'none',
          type: 'array',
        }).join('').toUpperCase();
      } catch (e) {
        return '';
      }
    }
  }
}
</script>

<style scoped>
.select-supplier-autocomplete {
  width: 100%;
}

.select-option-label-wrap {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
}
</style>

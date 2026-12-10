<template>
  <div class="app-container list-page config-page">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form class="query-form" :model="queryParams" ref="queryForm" size="small" :inline="true">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-input
              v-model="queryParams.configName"
              placeholder="参数名称"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <el-input
              v-model="queryParams.configKey"
              placeholder="参数键名"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <el-select v-model="queryParams.configType" placeholder="系统内置" clearable class="more-search-select-wrap apply-query-field">
              <el-option
                v-for="dict in dict.type.sys_yes_no"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>
        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item class="query-date-range-form-item query-item-inline">
              <span class="more-search-label">创建日期</span>
              <el-date-picker
                v-model="beginDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="开始日期"
                clearable
                class="query-date-picker apply-query-date"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="endDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="结束日期"
                clearable
                class="query-date-picker apply-query-date"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="mb8 list-toolbar">
      <div class="list-toolbar-left">
        <el-button type="primary" icon="el-icon-plus" size="small" class="spd-btn spd-btn--primary" @click="handleAdd" v-hasPermi="['system:config:add']">新增</el-button>
        <el-button type="warning" icon="el-icon-download" size="small" class="spd-btn" @click="handleExport" v-hasPermi="['system:config:export']">导出</el-button>
        <el-button type="info" icon="el-icon-refresh" size="small" class="spd-btn spd-btn--info" @click="handleRefreshCache" v-hasPermi="['system:config:remove']">刷新缓存</el-button>
        <el-button type="success" icon="el-icon-coin" size="small" class="spd-btn" @click="openSqlInitDialog" v-hasPermi="['system:config:edit', 'monitor:sqlinit:run']">结构补全</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
    <el-table
      ref="applyMainTable"
      v-loading="loading"
      :data="configList"
      class="table-compact apply-main-table"
      row-key="configId"
      :row-class-name="applyMainRowClassName"
      :height="mainTableHeight"
      border
      stripe
      @selection-change="handleSelectionChange"
      @sort-change="handleSortChange"
    >
      <el-table-column type="selection" width="55" align="center" class-name="apply-select-col" />
      <el-table-column type="index" label="序号" align="center" width="70" :index="indexMethod" show-overflow-tooltip />
      <el-table-column label="参数主键" align="center" prop="configId" width="100" sortable="custom" show-overflow-tooltip />
      <el-table-column label="参数名称" align="center" prop="configName" min-width="160" sortable="custom" show-overflow-tooltip />
      <el-table-column label="参数键名" align="center" prop="configKey" min-width="180" show-overflow-tooltip />
      <el-table-column label="参数键值" align="center" prop="configValue" min-width="160" show-overflow-tooltip />
      <el-table-column label="系统内置" align="center" prop="configType" width="100">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.sys_yes_no" :value="scope.row.configType"/>
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" min-width="160" show-overflow-tooltip />
      <el-table-column label="创建时间" align="center" prop="createTime" width="180" show-overflow-tooltip>
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.createTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" header-align="center" class-name="apply-action-col small-padding fixed-width" width="140">
        <template slot-scope="scope">
          <span style="white-space: nowrap; display: inline-block;">
            <el-button
              size="small"
              type="text"
              icon="el-icon-edit"
              @click="handleUpdate(scope.row)"
              v-hasPermi="['system:config:edit']"
              style="padding: 0 5px; margin: 0;"
            >修改</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-delete"
              class="is-danger"
              @click="handleDelete(scope.row)"
              v-hasPermi="['system:config:remove']"
              style="padding: 0 5px; margin: 0;"
            >删除</el-button>
          </span>
        </template>
      </el-table-column>
    </el-table>

    <div class="apply-pagination-wrap apply-pager-bar" ref="paginationWrap">
      <div class="pagination-summary"></div>
      <pagination
        :total="total"
        :page.sync="queryParams.pageNum"
        :limit.sync="queryParams.pageSize"
        :pager-count="7"
        @pagination="getList"
      />
    </div>
    </div>

    <!-- 添加或修改参数配置对话框 -->
    <ConfigEditDialog
      v-if="editDialogMounted"
      v-show="open"
    />

    <el-dialog title="数据结构补全" :visible.sync="sqlInitOpen" width="720px" append-to-body @open="loadSqlInitStatus">
      <el-alert
        title="不停服执行 material 幂等脚本。默认增量；全量需确认。可能耗时数分钟。"
        type="info"
        :closable="false"
        show-icon
        class="mb12"
      />
      <el-descriptions :column="2" border size="small" v-loading="sqlInitStatusLoading">
        <el-descriptions-item label="配置版本">{{ sqlInitStatus.schemaVersion || '-' }}</el-descriptions-item>
        <el-descriptions-item label="已应用版本">{{ sqlInitStatus.appliedVersion || '(无)' }}</el-descriptions-item>
        <el-descriptions-item label="任务">{{ sqlInitStatus.running ? '执行中' : '空闲' }}</el-descriptions-item>
        <el-descriptions-item label="一致">{{ sqlInitStatus.versionMatched ? '是' : '否' }}</el-descriptions-item>
      </el-descriptions>
      <pre class="sql-init-pre">{{ sqlInitResultText }}</pre>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="sqlInitRunning" @click="runSqlInit(false)">增量补全</el-button>
        <el-button type="warning" :loading="sqlInitRunning" @click="runSqlInit(true)">全量补全</el-button>
        <el-button @click="sqlInitOpen = false">关 闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { listConfig, getConfig, delConfig, addConfig, updateConfig, updateConfigByKey, refreshCache } from "@/api/system/config";
import { getSqlInitStatus, runSqlInit as postSqlInitRun } from "@/api/monitor/sqlInit";
import { getCustomerOptions } from "@/api/login";

export default {
  components: {
    ConfigEditDialog: () => import('./components/ConfigEditDialog')
  },
  name: "Config",
  dicts: ['sys_yes_no'],
  data() {
    return {
      /** 参数 hc.login.defaultCustomerId 下拉：耗材启用客户 */
      customerHcOptions: [],
      // 遮罩层
      loading: false, // A2：延后拉数前勿卡住转圈
      // 选中数组
      ids: [],
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      // 总条数
      total: 0,
      // 参数表格数据
      configList: [],
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 方案 A：首次打开后保持挂载
      editDialogMounted: false,
      sqlInitOpen: false,
      sqlInitStatusLoading: false,
      sqlInitRunning: false,
      sqlInitStatus: {},
      sqlInitLastResult: null,
      beginDate: undefined,
      endDate: undefined,
      mainTableHeight: 400,
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        configName: undefined,
        configKey: undefined,
        configType: undefined,
        orderByColumn: undefined,
        isAsc: undefined
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        configName: [
          { required: true, message: "参数名称不能为空", trigger: "blur" }
        ],
        configKey: [
          { required: true, message: "参数键名不能为空", trigger: "blur" }
        ],
        configValue: [
          {
            validator: (rule, value, callback) => {
              if (this.form.configKey === "hc.login.defaultCustomerId") {
                callback();
                return;
              }
              if (this.form.configKey === "sys.index.sidebarLogo") {
                if (value !== "1" && value !== "2") {
                  callback(new Error("侧边栏Logo参数值只能为 1 或 2"));
                } else {
                  callback();
                }
                return;
              }
              if (this.form.configKey === "sys.index.sidebarLogoUrl") {
                callback();
                return;
              }
              if (this.form.configKey === "sys.index.sidebarLogoEnabled") {
                const v = String(value == null ? "" : value).trim().toLowerCase();
                if (v !== "true" && v !== "false" && v !== "1" && v !== "0") {
                  callback(new Error("侧栏Logo开关只能为 true 或 false"));
                } else {
                  callback();
                }
                return;
              }
              if (this.form.configKey === "sys.kefu.info") {
                const lines = String(value == null ? "" : value)
                  .replace(/\r\n/g, "\n")
                  .split("\n")
                  .map(s => s.trim());
                const tech = lines[0] || "";
                const qr = lines[2] || "";
                if (!tech) {
                  callback(new Error("请填写参数键值1（客服技术电话）"));
                  return;
                }
                if (qr && !/\.png(\?.*)?$/i.test(qr)) {
                  callback(new Error("参数键值3须为 PNG 图片地址（以 .png 结尾）"));
                  return;
                }
                callback();
                return;
              }
              if (value === undefined || value === null || String(value).trim() === "") {
                callback(new Error("参数键值不能为空"));
              } else {
                callback();
              }
            },
            trigger: "blur"
          }
        ]
      }
    };
  },
  created() {
    this.loadHcCustomerOptions();
  },
  mounted() {
    this.$nextTick(() => {
      this.prefetchEditDialog();
    });
    this.$nextTick(() => {
      this.updateMainTableHeight();
      requestAnimationFrame(() => this.updateMainTableHeight());
      [50, 120, 300].forEach((ms) => setTimeout(() => this.updateMainTableHeight(), ms));
      requestAnimationFrame(() => {
        this.getList();
      });
    });
    window.addEventListener("resize", this.updateMainTableHeight);
  },
  beforeDestroy() {
    window.removeEventListener("resize", this.updateMainTableHeight);
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    total() {
      this.$nextTick(() => this.updateMainTableHeight());
    }
  },
  methods: {
    /** 预热异步组件并隐藏挂载，首开只切 v-show */
    prefetchEditDialog() {
      const run = () => {
        import('./components/ConfigEditDialog').catch(() => {});
        if (!this.editDialogMounted) {
          this.editDialogMounted = true;
        }
      };
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(() => run(), { timeout: 1500 });
      } else {
        setTimeout(run, 300);
      }
    },
    /** 打开编辑弹窗：先保证挂载，再用 open 显示（方案 A） */
    showEditDialog() {
      if (!this.editDialogMounted) {
        this.editDialogMounted = true;
        this.$nextTick(() => {
          requestAnimationFrame(() => {
            this.open = true;
          });
        });
        return;
      }
      this.open = true;
    },

    applyMainRowClassName({ row }) {
      return this.ids.indexOf(row.configId) !== -1 ? "apply-row-selected" : "";
    },
    indexMethod(index) {
      return (this.queryParams.pageNum - 1) * this.queryParams.pageSize + index + 1;
    },
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel;
      const pagWrap = this.$refs.paginationWrap;
      if (!panel || !panel.getBoundingClientRect) {
        return;
      }
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height;
      if (!panelH) {
        return;
      }
      const pagH = Math.max((pagWrap && pagWrap.offsetHeight) || 0, 56) + 8;
      const height = Math.max(200, Math.floor(panelH - pagH));
      if (Math.abs(this.mainTableHeight - height) >= 2) {
        this.mainTableHeight = height;
      }
      this.$nextTick(() => {
        const table = this.$refs.applyMainTable;
        if (table && table.doLayout) {
          table.doLayout();
        }
      });
    },
    loadHcCustomerOptions() {
      getCustomerOptions("hc").then(res => {
        this.customerHcOptions = res.data || [];
      }).catch(() => {
        this.customerHcOptions = [];
      });
    },
    /** 查询参数列表 */
    getList() {
      this.loading = true;
      listConfig(this.addDateRange({ ...this.queryParams }, [this.beginDate, this.endDate])).then(response => {
          this.configList = response.rows;
          this.total = response.total;
          this.loading = false;
          this.$nextTick(() => this.updateMainTableHeight());
        }
      );
    },
    // 取消按钮
    cancel() {
      this.open = false;
      this.$nextTick(() => {
        requestAnimationFrame(() => {
          this.reset();
        });
      });
    },
    // 表单重置
    reset() {
      this.form = {
        configId: undefined,
        configName: undefined,
        configKey: undefined,
        configValue: undefined,
        configType: "Y",
        remark: undefined
      };
      this.resetForm("form");
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 表头排序 */
    handleSortChange({ prop, order }) {
      if (!order) {
        this.queryParams.orderByColumn = undefined;
        this.queryParams.isAsc = undefined;
      } else {
        this.queryParams.orderByColumn = prop;
        this.queryParams.isAsc = order;
      }
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.beginDate = undefined;
      this.endDate = undefined;
      this.resetForm("queryForm");
      this.queryParams.configName = undefined;
      this.queryParams.configKey = undefined;
      this.queryParams.configType = undefined;
      this.queryParams.orderByColumn = undefined;
      this.queryParams.isAsc = undefined;
      if (this.$refs.applyMainTable) {
        this.$refs.applyMainTable.clearSort();
      }
      this.handleQuery();
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.showEditDialog();
      this.title = "添加参数";
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.configId)
      this.single = selection.length!=1
      this.multiple = !selection.length
    },
    /** 修改按钮操作（机构用户改本院覆盖；详情接口失败时回落行数据） */
    handleUpdate(row) {
      this.reset();
      const configId = row.configId || this.ids
      getConfig(configId).then(response => {
        this.form = response.data;
        this.showEditDialog();
        this.title = "修改参数";
      }).catch(() => {
        this.form = Object.assign({}, row);
        this.showEditDialog();
        this.title = "修改参数";
      });
    },
    /** 提交按钮 */
    submitForm: function() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          const logoKeys = ['sys.index.sidebarLogoUrl', 'sys.index.sidebarLogoEnabled', 'sys.index.sidebarLogo'];
          const isLogoKey = logoKeys.indexOf(this.form.configKey) !== -1;
          const afterSave = () => {
            this.$modal.msgSuccess("修改成功");
            this.open = false;
            this.getList();
            this.notifySidebarLogoIfNeeded();
          };
          if (this.form.configId != undefined) {
            if (isLogoKey) {
              updateConfigByKey({
                configKey: this.form.configKey,
                configValue: this.form.configValue == null ? '' : String(this.form.configValue)
              }).then(afterSave);
            } else {
              updateConfig(this.form).then(afterSave);
            }
          } else {
            addConfig(this.form).then(response => {
              this.$modal.msgSuccess("新增成功");
              this.open = false;
              this.getList();
              this.notifySidebarLogoIfNeeded();
            });
          }
        }
      });
    },
    /** 删除：平台删全局定义；机构清除本院覆盖（恢复平台默认值） */
    handleDelete(row) {
      const configIds = row.configId || this.ids;
      const tip = '是否确认删除参数编号为"' + configIds + '"的数据项？机构用户删除仅清除本院覆盖值。';
      this.$modal.confirm(tip).then(function() {
          return delConfig(configIds);
        }).then(() => {
          this.getList();
          this.$modal.msgSuccess("删除成功");
        }).catch(() => {});
    },
    /** 导出按钮操作 */
    handleExport() {
      this.download('system/config/export', {
        ...this.addDateRange({ ...this.queryParams }, [this.beginDate, this.endDate])
      }, `config_${new Date().getTime()}.xlsx`)
    },
    /** 刷新缓存按钮操作 */
    handleRefreshCache() {
      refreshCache().then(() => {
        this.$modal.msgSuccess("刷新成功");
        this.$root.$emit('sidebar-logo-reload');
      });
    },
    notifySidebarLogoIfNeeded() {
      const key = this.form && this.form.configKey;
      if (
        key === 'sys.index.sidebarLogo' ||
        key === 'sys.index.sidebarLogoUrl' ||
        key === 'sys.index.sidebarLogoEnabled'
      ) {
        this.$root.$emit('sidebar-logo-reload');
      }
    },
    parseKefuLines(raw) {
      const lines = String(raw == null ? "" : raw)
        .replace(/\r\n/g, "\n")
        .split("\n")
        .map(s => s.trim());
      return [lines[0] || "", lines[1] || "", lines[2] || ""];
    },
    writeKefuLines(tech, biz, qr) {
      if (!this.form) return;
      const t = String(tech == null ? "" : tech).trim();
      const b = String(biz == null ? "" : biz).trim();
      const q = String(qr == null ? "" : qr).trim();
      this.$set(this.form, "configValue", `${t}\n${b}\n${q}`);
    },
    openSqlInitDialog() {
      this.sqlInitOpen = true;
    },
    loadSqlInitStatus() {
      this.sqlInitStatusLoading = true;
      getSqlInitStatus().then(res => {
        this.sqlInitStatus = res.data || {};
        if (this.sqlInitStatus.lastManualResult) {
          this.sqlInitLastResult = this.sqlInitStatus.lastManualResult;
        }
      }).finally(() => {
        this.sqlInitStatusLoading = false;
      });
    },
    runSqlInit(forceFull) {
      const tip = forceFull
        ? '将执行全量 material 脚本，可能耗时较长。确认继续？'
        : '将执行增量结构补全。确认继续？';
      this.$modal.confirm(tip).then(() => {
        this.sqlInitRunning = true;
        this.$modal.loading(forceFull ? '正在全量补全…' : '正在增量补全…');
        return postSqlInitRun(forceFull);
      }).then(res => {
        this.sqlInitLastResult = res.data || res;
        this.$modal.msgSuccess(res.msg || '执行完成');
        this.loadSqlInitStatus();
      }).catch(() => {
        this.loadSqlInitStatus();
      }).finally(() => {
        this.sqlInitRunning = false;
        this.$modal.closeLoading();
      });
    }
  },
  computed: {
    kefuTechPhone: {
      get() {
        return this.parseKefuLines(this.form && this.form.configValue)[0] || "";
      },
      set(v) {
        this.writeKefuLines(v, this.kefuBizPhone, this.kefuQrUrl);
      }
    },
    kefuBizPhone: {
      get() {
        return this.parseKefuLines(this.form && this.form.configValue)[1] || "";
      },
      set(v) {
        this.writeKefuLines(this.kefuTechPhone, v, this.kefuQrUrl);
      }
    },
    kefuQrUrl: {
      get() {
        return this.parseKefuLines(this.form && this.form.configValue)[2] || "";
      },
      set(v) {
        this.writeKefuLines(this.kefuTechPhone, this.kefuBizPhone, v);
      }
    },
    sqlInitResultText() {
      const r = this.sqlInitLastResult || (this.sqlInitStatus && this.sqlInitStatus.lastManualResult);
      if (!r) return '暂无手工执行记录';
      try {
        return JSON.stringify(r, null, 2);
      } catch (e) {
        return String(r);
      }
    }
  }
};
</script>

<style scoped>
.app-container.config-page .list-query-panel .el-form .apply-query-date.el-date-editor {
  width: 150px;
}
.mb12 { margin-bottom: 12px; }
.sql-init-pre {
  margin-top: 12px;
  max-height: 280px;
  overflow: auto;
  background: #f5f7fa;
  padding: 10px;
  font-size: 12px;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>

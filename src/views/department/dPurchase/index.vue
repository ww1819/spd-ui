<template>
  <div class="app-container list-page d-purchase-page" :class="{ 'is-modal-open': open }">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <more-search-bar
          ref="moreSearchBar"
          v-model="moreSearchTypes"
          :options="moreSearchOptions"
          :storage-key="moreSearchStorageKey"
          :default-types="builtInMoreSearchDefaults"
          :auto-load="false"
          @change="onMoreSearchTypesChange"
          @search="handleQuery"
          @reset="resetQuery"
        >
          <div
            v-for="t in moreSearchTypes"
            :key="t"
            class="more-search-dynamic-field"
            :class="moreSearchFieldClass(t)"
          >
            <template v-if="t === 'warehouse'">
              <div class="query-select-wrapper more-search-select-wrap">
                <SelectWarehouse v-model="queryParams.warehouseId"/>
              </div>
            </template>
            <template v-else-if="t === 'department'">
              <div class="query-select-wrapper more-search-select-wrap">
                <SelectDepartment v-model="queryParams.departmentId" />
              </div>
            </template>
            <el-input
              v-else
              v-model="queryParams.purchaseBillNo"
              placeholder="申购单号"
              clearable
              class="more-search-input more-search-input--dynamic"
              @keyup.enter.native="handleQuery"
            />
          </div>
        </more-search-bar>

        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item class="query-date-range-form-item query-item-inline">
              <el-date-picker
                v-model="queryParams.beginDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="起始日期"
                clearable
                class="query-date-picker apply-query-date"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="queryParams.endDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="截止日期"
                clearable
                class="query-date-picker apply-query-date"
              />
            </el-form-item>
            <el-form-item prop="purchaseBillStatus" class="query-item-inline query-item-status">
              <el-select v-model="queryParams.purchaseBillStatus" placeholder="单据状态"
                         clearable
                         class="apply-query-field">
                <el-option v-for="dict in dict.type.purchase_status"
                           :key="dict.value"
                           :label="dict.value == '1' || dict.value == 1 ? '未审核' : dict.label"
                           :value="dict.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="mb8 list-toolbar">
      <div class="list-toolbar-left">
        <el-button
          type="primary"
          size="small"
          icon="el-icon-plus"
          class="spd-btn spd-btn--primary"
          @click="handleAdd"
          v-hasPermi="['department:purchase:add']"
        >新增</el-button>
        <el-button
          type="warning"
          size="small"
          icon="el-icon-download"
          class="spd-btn"
          @click="handleExport"
          v-hasPermi="['department:purchase:export']"
        >导出</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
    <el-table
      ref="applyMainTable"
      v-loading="loading"
      :data="purchaseList"
      class="table-compact apply-main-table"
      :row-class-name="rowPurchaseIndex"
      @selection-change="handleSelectionChange"
      :height="mainTableHeight"
      border
      stripe
    >
      <el-table-column type="selection" width="55" align="center" resizable class-name="apply-select-col" />
      <el-table-column label="序号" align="center" prop="index" width="55" show-overflow-tooltip resizable class-name="apply-index-col" />
      <el-table-column label="申购单号" align="left" header-align="center" prop="purchaseBillNo" width="180" show-overflow-tooltip resizable class-name="apply-col-billno">
        <template slot-scope="scope">
          <el-button type="text" @click="handleView(scope.row)">
            <span>{{ scope.row.purchaseBillNo }}</span>
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="制单日期" align="center" prop="createTime" width="180" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="仓库" align="center" prop="warehouse.name" width="120" show-overflow-tooltip resizable />
      <el-table-column label="高值/低值" align="center" width="90" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span>{{ formatIsGzLabel(scope.row.isGz) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="科室" align="center" prop="department.name" width="120" show-overflow-tooltip resizable label-class-name="list-th-accent" />
      <el-table-column label="制单人" align="center" width="100" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span>{{ formatCreatorName(scope.row) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="申购状态" align="center" prop="purchaseBillStatus" width="100" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <dict-tag v-if="scope.row.purchaseBillStatus != '1' && scope.row.purchaseBillStatus != 1" :options="dict.type.purchase_status" :value="scope.row.purchaseBillStatus"/>
          <el-tag v-else type="primary" size="small">未审核</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="计划引用" align="center" prop="purchasePlanRefStatus" width="96" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <el-tag :type="purchasePlanRefTagType(scope.row.purchasePlanRefStatus)" size="small">
            {{ purchasePlanRefLabel(scope.row.purchasePlanRefStatus) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="出库引用" align="center" prop="outboundRefStatus" width="96" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <el-tag :type="outboundRefTagType(scope.row.outboundRefStatus)" size="small">
            {{ outboundRefLabel(scope.row.outboundRefStatus) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="紧急程度" align="center" prop="urgencyLevel" width="100" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <dict-tag :options="dict.type.urgency_level" :value="scope.row.urgencyLevel"/>
        </template>
      </el-table-column>
      <el-table-column label="总金额" align="center" prop="totalAmount" width="120" show-overflow-tooltip resizable label-class-name="list-th-accent">
        <template slot-scope="scope">
          <span v-if="scope.row.totalAmount">{{ scope.row.totalAmount | formatCurrency }}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="期望到货日期" align="center" prop="expectedDeliveryDate" width="120" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.expectedDeliveryDate, '{y}-{m}-{d}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="审核人" align="center" width="100" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span>{{ formatAuditPersonName(scope.row) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="审核时间" align="center" width="180" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span v-if="isAuditedPurchase(scope.row) && scope.row.auditDate">{{ parseTime(scope.row.auditDate, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" width="150" show-overflow-tooltip resizable />
      <el-table-column label="操作" align="center" header-align="center" class-name="apply-action-col small-padding fixed-width" width="180">
        <template slot-scope="scope">
          <span style="white-space: nowrap; display: inline-block;">
            <el-button
              size="small"
              type="text"
              @click="handleView(scope.row)"
              v-if="scope.row.purchaseBillStatus == 2"
              style="padding: 0 5px; margin: 0;"
            >查看</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-download"
              @click="handleExportRowDetail(scope.row)"
              v-hasPermi="['department:purchase:export']"
              style="padding: 0 5px; margin: 0;"
            >导出明细</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-edit"
              @click="handleUpdate(scope.row)"
              v-hasPermi="['department:purchase:edit']"
              v-if="scope.row.purchaseBillStatus != 2"
              style="padding: 0 5px; margin: 0;"
            >修改</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-delete"
              @click="handleDelete(scope.row)"
              v-hasPermi="['department:purchase:remove']"
              v-if="scope.row.purchaseBillStatus != 2"
              style="padding: 0 5px; margin: 0;"
            >删除</el-button>
          </span>
        </template>
      </el-table-column>
    </el-table>

    <div
      class="apply-pagination-wrap apply-pager-bar"
      ref="paginationWrap"
      style="padding: 8px 14px; margin: 0; box-sizing: border-box;"
    >
      <div class="pagination-summary">
        <span class="summary-label">合计：</span>
        <span class="summary-text">总金额:</span>
        <span class="summary-amt">{{ listTotalAmtFormatted }}</span>
        <span class="summary-text">，当前页金额:</span>
        <span class="summary-amt">{{ pageTotalAmtFormatted }}</span>
      </div>
      <pagination
        :total="total"
        :page.sync="queryParams.pageNum"
        :limit.sync="queryParams.pageSize"
        :pager-count="7"
        @pagination="getList"
      />
    </div>
    </div>

    <!-- 添加或修改科室申购对话框；key 用于弹窗内新增单据原地重挂 -->
    <DPurchaseEditDialog
      v-if="editDialogMounted"
      v-show="open"
      :key="editDialogKey"
    />

    <!-- 耗材选择组件 -->
    <SelectMaterialForPurchase
      v-if="DialogComponentShow"
      :DialogComponentShow="DialogComponentShow"
      :warehouseValue="form.warehouseId"
      :isGzValue="form.isGz"
      :excludeMaterialIds="selectedMaterialIds"
      @closeDialog="closeDialog"
      @selectData="selectData"
    ></SelectMaterialForPurchase>
  </div>
</template>

<script>
import { listPurchase, getPurchase, delPurchase, addPurchase, updatePurchase } from "@/api/department/purchase";
import { assertBillHasMaterialEntries, normalizeBillMaterialLineQtyDefaultOne } from '@/utils/billEntryValidate';
import { assertMinPackageQtyOnSave } from '@/utils/minPackageQty';
import SelectWarehouse from '@/components/SelectModel/SelectWarehouse';
import SelectDepartment from '@/components/SelectModel/SelectDepartment';
import SelectMaterialForPurchase from '@/components/SelectModel/SelectMaterialForPurchase';
import { runConfiguredTableExport } from '@/utils/tableExportRunner'
import { formatIsGzLabel } from '@/utils/purchaseAggEntry';
import { buildDefaultDateRange } from '@/utils/defaultDateRange';

export default {
  // 须与菜单 path「dPurchase」→ 路由 name「DPurchase」一致
  name: "DPurchase",
  dicts: ['purchase_status', 'urgency_level'],
  components: {
    SelectWarehouse,
    SelectDepartment,
    SelectMaterialForPurchase,
    DPurchaseEditDialog: () => import('./components/DPurchaseEditDialog')
  },
  data() {
    return {
      // 遮罩层
      loading: true,
      DialogComponentShow: false,
      currentRow: null, // 当前选择耗材的行
      // 选中数组
      ids: [],
      // 子表选中数据
      checkedDepPurchaseApplyEntry: [],
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      moreSearchTypes: [],
      moreSearchOptions: [
        { label: "申购单号", value: "purchaseBillNo" },
        { label: "仓库", value: "warehouse" },
        { label: "科室", value: "department" }
      ],
      // 总条数
      total: 0,
      totalInfo: { totalAmt: 0 },
      // 科室申购表格数据
      purchaseList: [],
      // 科室申购明细表格数据
      depPurchaseApplyEntryList: [],
      // 紧急程度文本显示
      urgencyLevelText: '',
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 方案 A：首次打开后保持挂载
      editDialogMounted: false,
      /** 弹窗实例 key：新增单据时原地重挂，避免仍停在「查看科室申购」 */
      editDialogKey: 0,
      //是否显示
      action: true,
      // 新增明细后静默自动保存
      purchaseAutoSaveTimer: null,
      purchaseDraftSaving: false,
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        purchaseBillNo: null,
        ...buildDefaultDateRange(),
        warehouseId: null,
        isGz: null,
        departmentId: null,
        userId: null,
        purchaseBillStatus: null,
        urgencyLevel: null,
      },
      // 主表高度（对齐到货验收：按明细框剩余高度计算）
      mainTableHeight: 400,
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        warehouseId: [
          { required: true, message: "仓库不能为空", trigger: "blur" }
        ],
        isGz: [
          { required: true, message: "请选择高值/低值", trigger: "change" }
        ],
        urgencyLevel: [
          { required: true, message: "紧急程度不能为空", trigger: "blur" }
        ],
      }
    };
  },
  computed: {
    listTotalAmtFormatted() {
      const v = this.totalInfo && this.totalInfo.totalAmt != null ? this.totalInfo.totalAmt : 0;
      return this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(v)
        : Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    pageTotalAmtFormatted() {
      const list = this.purchaseList || [];
      const s = list.reduce((acc, row) => acc + Number(row && row.totalAmount != null ? row.totalAmount : 0), 0);
      const v = Number.isFinite(s) ? s : 0;
      return this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(v)
        : v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    moreSearchStorageKey() {
      return "spd.department.dPurchase.moreSearchTypes";
    },
    builtInMoreSearchDefaults() {
      return this.moreSearchOptions.map(o => o.value);
    },
    /** 明细表固定高度：表体滚动，合计固定在表格最底部 */
    detailTableHeight() {
      return 'max(300px, calc(100vh - 320px))';
    },
    /** 新增明细后（或弹窗打开中）锁定仓库、科室，避免跨仓库/科室混入明细 */
    isDeptWhLocked() {
      return this.DialogComponentShow || (this.depPurchaseApplyEntryList && this.depPurchaseApplyEntryList.length > 0);
    },
    /** 当前明细已选耗材ID，用于选择弹窗过滤重复 */
    selectedMaterialIds() {
      return (this.depPurchaseApplyEntryList || [])
        .map(item => item && item.materialId)
        .filter(id => id !== null && id !== undefined && id !== '');
    },
    /** 制单人展示：优先中文姓名 */
    creatorDisplayName() {
      if (this.form.createrPersonName) {
        return this.form.createrPersonName;
      }
      if (this.form.user) {
        return this.form.user.nickName || this.form.user.userName || '';
      }
      return this.form.userName || '';
    }
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    total() {
      this.$nextTick(() => this.updateMainTableHeight());
    }
  },
  created() {
    this.moreSearchTypes = this.loadMoreSearchDefaults();
    this.onMoreSearchTypesChange();
    this.getList();
  },
  mounted() {
    this.$nextTick(() => {
      this.prefetchEditDialog();
    });
    window.addEventListener('resize', this.onApplyWindowResize);
    this.scheduleApplyLayoutRefresh();
  },
  activated() {
    this.scheduleApplyLayoutRefresh();
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onApplyWindowResize);
  },
  methods: {
    /** 预热异步组件并隐藏挂载，首开只切 v-show */
    prefetchEditDialog() {
      const run = () => {
        import('./components/DPurchaseEditDialog').catch(() => {});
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

    onApplyWindowResize() {
      this.updateMainTableHeight();
    },
    scheduleApplyLayoutRefresh() {
      const run = () => this.updateMainTableHeight();
      this.$nextTick(() => {
        run();
        requestAnimationFrame(() => {
          run();
          [50, 120, 300].forEach((ms) => setTimeout(run, ms));
        });
      });
    },
    /** 与到货验收一致：按明细框剩余高度算主表高度 */
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel;
      const pagWrap = this.$refs.paginationWrap;
      if (!panel || !panel.getBoundingClientRect) return;
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height;
      if (!panelH) return;
      const pagH = Math.max((pagWrap && (pagWrap.offsetHeight || pagWrap.getBoundingClientRect().height)) || 0, 44);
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
    formatIsGzLabel,
    formatCreatorName(row) {
      if (!row) return '--';
      const name = row.createrPersonName
        || (row.user && (row.user.nickName || row.user.userName));
      return name || '--';
    },
    purchasePlanRefLabel(status) {
      const s = status == null || status === '' ? 0 : Number(status);
      const map = { 0: '未引用', 1: '部分引用', 2: '全部引用', 3: '计划驳回' };
      return map[s] != null ? map[s] : '--';
    },
    purchasePlanRefTagType(status) {
      const s = status == null || status === '' ? 0 : Number(status);
      const map = { 0: 'info', 1: 'warning', 2: 'success', 3: 'danger' };
      return map[s] || 'info';
    },
    outboundRefLabel(status) {
      const s = status == null || status === '' ? 0 : Number(status);
      const map = { 0: '未引用', 1: '部分引用', 2: '全部引用' };
      return map[s] != null ? map[s] : '--';
    },
    outboundRefTagType(status) {
      const s = status == null || status === '' ? 0 : Number(status);
      const map = { 0: 'info', 1: 'warning', 2: 'success' };
      return map[s] || 'info';
    },
    formatAuditPersonName(row) {
      if (!row || !this.isAuditedPurchase(row)) return '--';
      return row.auditPersonName || '--';
    },
    isAuditedPurchase(row) {
      const s = row && row.purchaseBillStatus;
      return s === 2 || s === '2';
    },
    ensureFormCreatorUserId() {
      const uid = this.$store.state.user && this.$store.state.user.userId;
      if (uid != null && uid !== '') {
        this.form.userId = uid;
      }
    },
    /** 同步制单人/审核人展示字段 */
    syncCreatorAndAuditDisplay(data) {
      if (!data) return;
      if (data.createrPersonName) {
        this.form.userName = data.createrPersonName;
      } else if (data.user) {
        this.form.userName =
          data.user.nickName || data.user.name || data.user.userName || this.form.userName;
      } else if (!this.form.userName && data.userId) {
        const currentUser = this.$store.state.user;
        if (currentUser && currentUser.userId == data.userId) {
          this.form.userName = currentUser.nickName || currentUser.name || currentUser.userName || '';
        }
      }
    },
    /** 查询科室申购列表 */
    getList() {
      this.loading = true;
      const queryParams = { ...this.queryParams };
      this.applyMoreSearchToQueryParams(queryParams);
      listPurchase(queryParams).then(response => {
        this.purchaseList = response.rows;
        this.total = response.total;
        const ti = response.totalInfo || {};
        const raw = ti.totalAmt != null ? ti.totalAmt : 0;
        const amt = Number(raw);
        this.totalInfo = { totalAmt: Number.isFinite(amt) ? amt : 0 };
        this.loading = false;
        this.$nextTick(() => this.updateMainTableHeight());
        if ((!Number.isFinite(amt) || amt === 0) && this.total > 0) {
          this.fillListTotalAmtFallback(queryParams);
        }
      });
    },
    fillListTotalAmtFallback(queryParams) {
      const pageSize = Math.min(Number(this.total) || 0, 5000);
      if (pageSize <= 0) return;
      listPurchase({ ...queryParams, pageNum: 1, pageSize }).then(res => {
        const rows = (res && res.rows) || [];
        const sum = rows.reduce((acc, row) => acc + Number(row && row.totalAmount != null ? row.totalAmount : 0), 0);
        if (Number.isFinite(sum) && sum !== 0) {
          this.totalInfo = { totalAmt: sum };
        }
      }).catch(() => {});
    },
    //当天日期
    getBillDate(){
      let now = new Date();
      let year = now.getFullYear();
      let month = now.getMonth() + 1;
      let day = now.getDate();
      return year + "-" + month + "-" + day;
    },
    // 取消按钮
    cancel() {
      if (this.purchaseAutoSaveTimer) {
        clearTimeout(this.purchaseAutoSaveTimer);
        this.purchaseAutoSaveTimer = null;
      }
      this.open = false;
      this.reset();
    },
    // 表单重置
    reset() {
      this.form = {
        id: null,
        purchaseBillNo: null,
        purchaseBillDate: null,
        warehouseId: null,
        isGz: null,
        departmentId: null,
        userId: null,
        userName: null,
        purchaseBillStatus: null,
        totalAmount: null,
        urgencyLevel: null,
        expectedDeliveryDate: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null,
        remark: null
      };
      this.depPurchaseApplyEntryList = [];
      this.resetForm("form");
    },
    //数量改变事件
    qtyChange(row){
      let totalAmt = 0;
      if(row.qty && row.unitPrice){
        totalAmt = row.qty * row.unitPrice;
      }else{
        totalAmt = 0;
      }
      row.amt = this.toMoneyStorage(totalAmt);
      this.calculateTotalAmount();
    },
    //价格改变事件
    priceChange(row){
      let totalAmt = 0;
      if(row.qty && row.unitPrice){
        totalAmt = row.qty * row.unitPrice;
      }else{
        totalAmt = 0;
      }
      row.amt = this.toMoneyStorage(totalAmt);
      this.calculateTotalAmount();
    },
    //计算总金额
    calculateTotalAmount(){
      let total = 0;
      this.depPurchaseApplyEntryList.forEach(item => {
        if(item.amt){
          total += parseFloat(item.amt);
        }
      });
      this.form.totalAmount = this.toMoneyStorage(total);
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm("queryForm");
      Object.assign(this.queryParams, buildDefaultDateRange());
      this.moreSearchTypes = this.loadMoreSearchDefaults();
      this.onMoreSearchTypesChange();
      this.handleQuery();
    },
    moreSearchFieldClass(t) {
      if (['warehouse', 'department'].includes(t)) {
        return 'more-search-field--select';
      }
      return 'more-search-field--text';
    },
    loadMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar;
      if (bar && typeof bar.loadDefaults === "function") {
        return bar.loadDefaults();
      }
      const fallback = this.builtInMoreSearchDefaults.slice();
      try {
        const raw = localStorage.getItem(this.moreSearchStorageKey);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return fallback;
        const allow = new Set(this.moreSearchOptions.map(o => o.value));
        const cleaned = parsed.filter(v => allow.has(v));
        return cleaned.length ? cleaned : fallback;
      } catch (e) {
        return fallback;
      }
    },
    applyMoreSearchToQueryParams(target) {
      const set = new Set(this.moreSearchTypes || []);
      const map = {
        purchaseBillNo: 'purchaseBillNo',
        warehouse: 'warehouseId',
        department: 'departmentId'
      };
      Object.keys(map).forEach((type) => {
        if (!set.has(type)) {
          target[map[type]] = null;
        }
      });
    },
    onMoreSearchTypesChange() {
      this.applyMoreSearchToQueryParams(this.queryParams);
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.id)
      this.single = selection.length!==1
      this.multiple = !selection.length
    },
    /** 明细表合计（与科室申领弹窗一致） */
    getPurchaseSummaries(param) {
      const { columns, data } = param;
      const sums = [];
      const sumNumProp = (prop) => {
        let t = 0;
        data.forEach((item) => {
          const v = item[prop];
          if (v != null && v !== '' && !isNaN(v)) {
            t += parseFloat(v);
          }
        });
        return t;
      };
      columns.forEach((column, index) => {
        if (index === 1) {
          sums[index] = '合计';
          return;
        }
        if (column.property === 'qty') {
          sums[index] = sumNumProp('qty');
        } else if (column.property === 'amt') {
          let totalAmount = 0;
          data.forEach((item) => {
            if (item.amt != null && item.amt !== '' && !isNaN(item.amt)) {
              totalAmount += parseFloat(item.amt);
            }
          });
          sums[index] = '¥' + this.formatAmount(totalAmount);
        } else {
          sums[index] = '';
        }
      });
      return sums;
    },
    /** 科室申购序号 */
    rowPurchaseIndex({ row, rowIndex }) {
      row.index = (this.queryParams.pageNum - 1) * this.queryParams.pageSize + rowIndex + 1;
    },
    /** 查看按钮操作 */
    handleView(row){
      const id = row.id
      getPurchase(id).then(response => {
        this.form = response.data;
        this.syncCreatorAndAuditDisplay(response.data);
        this.depPurchaseApplyEntryList = response.data.depPurchaseApplyEntryList || [];
        this.showEditDialog();
        this.action = false;

        if (response.data.purchaseBillStatus == 1) {
          this.form.purchaseBillStatus = '1';
        }else if(response.data.purchaseBillStatus == 2){
          this.form.purchaseBillStatus = '2';
        }else{
          this.form.purchaseBillStatus = '3';
        }
        // 设置紧急程度文本显示
        this.setUrgencyLevelText(response.data.urgencyLevel);
        // 确保紧急程度下拉框使用字符串值，避免显示纯数字
        this.form.urgencyLevel = response.data.urgencyLevel != null ? String(response.data.urgencyLevel) : '';

        this.title = "查看科室申购";
      });
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      // 设置制单人为当前用户
      const currentUser = this.$store.state.user;
      if (currentUser) {
        this.form.userId = currentUser.userId;
        // 优先显示中文姓名（nickName），避免显示登录名 admin
        this.form.userName = currentUser.nickName || currentUser.name || currentUser.userName || '';
      }
      this.showEditDialog();
      this.form.purchaseBillStatus = '1';
      this.form.purchaseBillDate = this.getBillDate();
      this.form.urgencyLevel = '1';
      this.title = "添加科室申购";
      this.action = true;
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const id = row.id || this.ids
      getPurchase(id).then(response => {
        this.form = response.data;
        this.syncCreatorAndAuditDisplay(response.data);
        this.depPurchaseApplyEntryList = response.data.depPurchaseApplyEntryList || [];
        // 设置紧急程度文本显示
        this.setUrgencyLevelText(response.data.urgencyLevel);
        // 确保紧急程度下拉框使用字符串值，避免显示纯数字
        this.form.urgencyLevel = response.data.urgencyLevel != null ? String(response.data.urgencyLevel) : '';

        this.showEditDialog();
        this.action = true;
        this.form.purchaseBillStatus = '1';
        this.title = "修改科室申购";
      });
    },
    /** 提交按钮 */
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (!assertBillHasMaterialEntries(this.depPurchaseApplyEntryList, this, '请至少添加一条有效明细（选择耗材）')) {
            return;
          }
          const materialLines = (this.depPurchaseApplyEntryList || []).filter(item => item && item.materialId);
          if (!assertMinPackageQtyOnSave(this, materialLines, '科室申购')) {
            return;
          }
          normalizeBillMaterialLineQtyDefaultOne(this.depPurchaseApplyEntryList);
          this.calculateTotalAmount();
          this.form.depPurchaseApplyEntryList = this.depPurchaseApplyEntryList;
          if (!this.form.id) {
            this.ensureFormCreatorUserId();
          }
          if (this.form.id != null) {
            updatePurchase(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              // this.open = false; // 保存后不关闭页面
              this.getList();
            });
          } else {
            addPurchase(this.form).then(response => {
              this.$modal.msgSuccess("新增成功");
              // 保存成功后，更新表单ID，以便后续修改
              if (response.data) {
                this.form.id = response.data.id;
                this.form.purchaseBillNo = response.data.purchaseBillNo || this.form.purchaseBillNo;
              }
              // this.open = false; // 保存后不关闭页面
              this.getList();
            });
          }
        }
      });
    },
    /** 弹窗内新增单据：不关弹窗；清空当前单并按列表「新增」初始化，切到添加科室申购 */
    handleModalNewBill() {
      const hasContent = !!(this.form && this.form.id)
        || (Array.isArray(this.depPurchaseApplyEntryList) && this.depPurchaseApplyEntryList.length > 0);
      const startNew = () => {
        this.checkedDepPurchaseApplyEntry = [];
        this.action = true;
        this.title = '添加科室申购';
        this.handleAdd();
        this.form.id = null;
        this.form.purchaseBillNo = null;
        this.$set(this.form, 'purchaseBillStatus', '1');
        this.editDialogKey += 1;
        this.$nextTick(() => {
          this.action = true;
          this.title = '添加科室申购';
          this.$set(this.form, 'purchaseBillStatus', '1');
        });
      };
      if (!hasContent) {
        startNew();
        return;
      }
      this.$modal.confirm('将清空当前单据并开始新增，是否继续？').then(() => {
        setTimeout(() => startNew(), 100);
      }).catch(() => {});
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const ids = row.id != null ? row.id : this.ids;
      this.$modal.confirm('是否确认删除所选科室申购数据？').then(() => {
        return delPurchase(ids);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    /** 科室申购明细序号 */
    rowDepPurchaseApplyEntryIndex({ row, rowIndex }) {
      row.index = rowIndex + 1;
    },
    /** 科室申购明细添加按钮操作 */
    handleAddDepPurchaseApplyEntry() {
      let obj = {};
      obj.materialId = null;
      obj.materialCode = "";
      obj.materialName = "";
      obj.materialSpec = "";
      obj.unit = "";
      obj.unitPrice = "";
      obj.qty = "";
      obj.amt = "";
      obj.reason = "";
      obj.supplierName = "";
      obj.brand = "";
      obj.model = "";
      obj.producer = "";
      obj.remark = "";
      obj.purchaseBillNo = (this.form && this.form.purchaseBillNo) || "";
      this.depPurchaseApplyEntryList.push(obj);
    },
    /** 添加耗材行 */
    addMaterialRow() {
      if (!this.form.warehouseId) {
        this.$modal.msgWarning("请先选择仓库");
        return;
      }
      if (!this.form.isGz) {
        this.$modal.msgWarning("请先选择高值/低值");
        return;
      }
      if (!this.form.departmentId) {
        this.$modal.msgWarning("请先选择科室");
        return;
      }
      this.currentRow = null; // 标记为批量添加
      this.DialogComponentShow = true;
    },
    /** 选择耗材 */
    selectMaterial(row) {
      this.currentRow = row;
      this.DialogComponentShow = true;
    },
    /** 清除耗材 */
    clearMaterial(row) {
      row.materialId = null;
      row.materialCode = "";
      row.materialName = "";
      row.materialSpec = "";
      row.unit = "";
      row.unitPrice = "";
      row.brand = "";
      row.supplierName = "";
      row.model = "";
      row.qty = "";
      row.amt = "";
      this.calculateTotalAmount();
    },
    /** 关闭选择耗材弹窗 */
    closeDialog() {
      this.DialogComponentShow = false;
      this.currentRow = null;
    },
    /** 处理选择的耗材数据 */
    selectData(val) {
      let addedCount = 0;
      if (val && val.length > 0) {
        const exist = new Set((this.depPurchaseApplyEntryList || []).map(i => String(i.materialId)).filter(Boolean));
        if (this.currentRow) {
          // 单行修改模式
          const material = val[0]; // 只取第一个选择的耗材
          if (material && material.id != null && exist.has(String(material.id))) {
            this.$modal.msgWarning("该耗材已存在于申购明细中，请勿重复添加");
            this.closeDialog();
            return;
          }
          this.fillMaterialData(this.currentRow, material);
          addedCount = 1;
        } else {
          // 批量添加模式
          let skip = 0;
          val.forEach(material => {
            if (!material || material.id == null || exist.has(String(material.id))) {
              skip++;
              return;
            }
            let obj = {};
            this.fillMaterialData(obj, material);
            this.depPurchaseApplyEntryList.push(obj);
            exist.add(String(material.id));
            addedCount++;
          });
          if (skip > 0) {
            this.$modal.msgWarning(`已自动过滤 ${skip} 条重复耗材明细`);
          }
        }
      }
      if (addedCount > 0) {
        this.debouncedAutoSavePurchase();
      }
      this.closeDialog();
    },
    /** 填充耗材数据到行 */
    fillMaterialData(row, material) {
      row.materialId = material.id;
      row.materialCode = material.code || '';
      row.materialName = material.name;
      row.minPackageQty = material.minPackageQty != null ? material.minPackageQty : null;
      row.material = material;
      row.materialSpec = material.speci || '';
      // 单位：支持多种字段路径
      row.unit = (material.fdUnit && material.fdUnit.unitName) ||
                 (material.unit && (material.unit.unitName || material.unit.name)) ||
                 '';
      // 单价：优先使用price，其次使用prince
      row.unitPrice = material.price || material.prince || '';
      row.brand = material.brand || '';
      row.supplierName = material.supplier ? material.supplier.name : '';
      row.model = material.model || '';
      // 生产厂家：支持多种字段路径
      row.producer = (material.fdFactory && material.fdFactory.factoryName) ||
                     material.producer ||
                     '';
      // 申购数量默认按最小包装数回填；为空/空白/0/无效时回填 1
      if (row.qty == null || row.qty === '') {
        row.qty = String(this.getDefaultPurchaseQtyFromMaterial(material));
      }
      row.amt = row.amt || '';
      row.reason = row.reason || '';
      row.remark = row.remark || '';
      row.purchaseBillNo = (this.form && this.form.purchaseBillNo) || row.purchaseBillNo || '';

      // 如果有数量，自动计算金额
      if (row.qty && row.unitPrice) {
        this.qtyChange(row);
      }
    },
    /**
     * 科室申购默认数量：优先最小包装数；为空/空白/0/无效时返回 1。
     * 兼容常见字段名和 packageSpeci 中首个数字（如 "10支/盒" -> 10）。
     */
    getDefaultPurchaseQtyFromMaterial(material) {
      if (!material || typeof material !== "object") {
        return 1;
      }
      const toPositiveInt = (v) => {
        if (v == null || String(v).trim() === "") {
          return null;
        }
        const n = Number(v);
        if (!Number.isFinite(n) || n <= 0) {
          return null;
        }
        return Math.max(1, Math.floor(n));
      };
      for (const key of ["minPackageQty", "minPackQty", "minimumPackageQty", "min_package_qty"]) {
        const n = toPositiveInt(material[key]);
        if (n != null) {
          return n;
        }
      }
      const ps = material.packageSpeci;
      if (ps != null && String(ps).trim() !== "") {
        const txt = String(ps).trim();
        const pure = toPositiveInt(txt);
        if (pure != null) {
          return pure;
        }
        const mch = txt.match(/\d+(?:\.\d+)?/);
        if (mch) {
          const n = toPositiveInt(mch[0]);
          if (n != null) {
            return n;
          }
        }
      }
      return 1;
    },
    // 新增明细后防抖自动保存草稿，避免频繁请求
    debouncedAutoSavePurchase() {
      if (this.purchaseAutoSaveTimer) {
        clearTimeout(this.purchaseAutoSaveTimer);
      }
      this.purchaseAutoSaveTimer = setTimeout(() => {
        this.purchaseAutoSaveTimer = null;
        this.savePurchaseDraftSilently();
      }, 500);
    },
    // 科室申购静默保存（不关闭页面，不弹成功提示）
    savePurchaseDraftSilently() {
      if (!this.open || !this.action || this.purchaseDraftSaving) {
        return;
      }
      const list = (this.depPurchaseApplyEntryList || []).filter(item => item && item.materialId);
      if (!list.length || !this.form.warehouseId || !this.form.departmentId) {
        return;
      }
      if (!assertMinPackageQtyOnSave(this, list, '科室申购')) {
        return;
      }
      normalizeBillMaterialLineQtyDefaultOne(this.depPurchaseApplyEntryList);
      this.calculateTotalAmount();
      this.purchaseDraftSaving = true;
      this.form.depPurchaseApplyEntryList = this.depPurchaseApplyEntryList;
      const ax = { headers: { repeatSubmit: false, hideError: true } };
      const done = () => {
        this.purchaseDraftSaving = false;
      };
      if (this.form.id != null) {
        updatePurchase(this.form, ax).then(() => {}).catch(() => {}).finally(done);
      } else {
        addPurchase(this.form, ax).then((response) => {
          if (response && response.data) {
            if (response.data.id) {
              this.form.id = response.data.id;
            }
            if (response.data.purchaseBillNo) {
              this.form.purchaseBillNo = response.data.purchaseBillNo;
            }
            if (this.title === "添加科室申购") {
              this.title = "修改科室申购";
            }
          }
        }).catch(() => {}).finally(done);
      }
    },
    /** 设置紧急程度文本显示 */
    setUrgencyLevelText(urgencyLevel) {
      if (urgencyLevel !== null && urgencyLevel !== undefined) {
        const dict = this.dict.type.urgency_level.find(d => d.value == urgencyLevel || d.value === String(urgencyLevel));
        this.urgencyLevelText = dict ? dict.label : '--';
      } else {
        this.urgencyLevelText = '--';
      }
    },
    /** 科室申购明细删除按钮操作 */
    handleDeleteDepPurchaseApplyEntry() {
      if (this.checkedDepPurchaseApplyEntry.length == 0) {
        this.$modal.msgError("请先选择要删除的科室申购明细数据");
      } else {
        const depPurchaseApplyEntryList = this.depPurchaseApplyEntryList;
        const checkedDepPurchaseApplyEntry = this.checkedDepPurchaseApplyEntry;
        this.depPurchaseApplyEntryList = depPurchaseApplyEntryList.filter(function(item) {
          return checkedDepPurchaseApplyEntry.indexOf(item.index) == -1
        });
        this.calculateTotalAmount();
      }
    },
    /** 复选框选中数据 */
    handleDepPurchaseApplyEntrySelectionChange(selection) {
      this.checkedDepPurchaseApplyEntry = selection.map(item => item.index)
    },
    /** 单据列表行：导出该单明细 */
    handleExportRowDetail(row) {
      if (!row || !row.id) {
        return
      }
      this.download('department/purchase/export', {
        ...this.buildExportQueryParams(),
        exportBillIds: String(row.id)
      }, `purchase_${row.purchaseBillNo || row.id}_${new Date().getTime()}.xlsx`)
    },
    /** 导出按钮操作（导出勾选单据明细） */
    async handleExport() {
      const urgencyDict = (this.dict && this.dict.type && this.dict.type.urgency_level) || []
      const statusDict = (this.dict && this.dict.type && this.dict.type.purchase_status) || []
      const idSet = this.ids && this.ids.length ? new Set(this.ids.map(id => String(id))) : null
      const query = { ...this.queryParams };
      this.applyMoreSearchToQueryParams(query);

      const dictLabel = (options, value) => {
        const v = value == null ? '' : String(value)
        const hit = (options || []).find(d => String(d.value) === v)
        return hit ? hit.label : v
      }
      const fmtDate = (v) => {
        if (!v) return ''
        const d = new Date(v)
        if (Number.isNaN(d.getTime())) return v
        const y = d.getFullYear()
        const m = String(d.getMonth() + 1).padStart(2, '0')
        const day = String(d.getDate()).padStart(2, '0')
        return `${y}-${m}-${day}`
      }

      try {
        const result = await runConfiguredTableExport({
          reportTitle: '科室申购',
          dateRangeKeys: { start: 'beginDate', end: 'endDate' },
          query: query,
          pageSize: 500,
          mode: 'all',
          fetchPage: (params) => listPurchase(params),
          rowFilter: idSet ? (row) => row && idSet.has(String(row.id)) : null,
          sheetName: '科室申购',
          summaryRow: ({ rawRows, headers }) => {
            const row = {}
            headers.forEach((h) => { row[h] = '' })
            row['申购单号'] = '合计'
            const sum = (rawRows || []).reduce((s, r) => {
              const n = Number(r && r.totalAmount)
              return s + (Number.isFinite(n) ? n : 0)
            }, 0)
            row['总金额'] = sum > 0 ? `¥${this.formatAmount(sum)}` : '--'
            return row
          },
          columns: [
            {
              label: '序号',
              valueGetter: (_, index) => index + 1
            },
            { label: '申购单号', prop: 'purchaseBillNo' },
            {
              label: '制单日期',
              valueGetter: (row) => fmtDate(row && row.purchaseBillDate)
            },
            { label: '仓库', prop: 'warehouse.name' },
            { label: '科室', prop: 'department.name' },
            { label: '制单人', prop: 'createrPersonName' },
            { label: '审核人', prop: 'auditPersonName' },
            { label: '审核时间', prop: 'auditDate' },
            {
              label: '申购状态',
              valueGetter: (row) => {
                const s = row && row.purchaseBillStatus
                if (String(s) === '1') return '未审核'
                return dictLabel(statusDict, s)
              }
            },
            {
              label: '紧急程度',
              valueGetter: (row) => dictLabel(urgencyDict, row && row.urgencyLevel)
            },
            {
              label: '总金额',
              valueGetter: (row) => {
                const n = Number(row && row.totalAmount)
                return Number.isFinite(n) && n > 0 ? `¥${this.formatAmount(n)}` : '--'
              }
            },
            {
              label: '期望到货日期',
              valueGetter: (row) => fmtDate(row && row.expectedDeliveryDate)
            },
            { label: '备注', prop: 'remark' }
          ]
        })
        if (idSet && result.rowCount === 0) {
          this.$modal.msgWarning('当前筛选条件下未找到勾选单据')
          return
        }
        this.$modal.msgSuccess(`已导出 ${result.rowCount} 条`)
      } catch (e) {
        this.$modal.msgWarning(e && e.message ? e.message : '导出失败')
      }
    },
    buildExportQueryParams() {
      const params = { ...this.queryParams };
      this.applyMoreSearchToQueryParams(params);
      return params;
    }
  }
};
</script>

<style scoped>
/* 内部弹窗样式 - 与科室申领 dApply 弹窗一致 */
/* 与科室申领 dApply：遮罩相对 .app-container 铺满主内容区，不盖住侧栏 */
::v-deep .local-modal-mask{
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.3);
  z-index: 1000;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
  overflow: hidden;
}

::v-deep .local-modal-content{
  background: #fff;
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: hidden;
  display: flex;
  flex-direction: column;
  padding-bottom: 16px;
  box-sizing: border-box;
}

::v-deep .modal-header{
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 20px;
  border-bottom: 1px solid #EBEEF5;
  background: #EBEEF5;
  min-height: 40px;
}

::v-deep .modal-title{
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

::v-deep .close-btn{
  border: none;
  background: transparent;
}

::v-deep .close-btn:hover{
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}

::v-deep .modal-footer{
  padding: 16px 24px;
  text-align: right;
  border-top: 1px solid #EBEEF5;
  background: #F5F7FA;
}

::v-deep .modal-footer .el-button{
  margin-left: 12px;
}

::v-deep .local-modal-content .el-form{
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 6px 20px 12px;
  background: #fff;
  box-shadow: none;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
}

/* 弹窗内顶部字段区 */
::v-deep .local-modal-content .form-fields-container{
  background: #fff;
  padding: 8px 16px 8px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  margin-bottom: 8px;
  margin-left: -20px;
  margin-right: -20px;
  width: calc(100% + 40px);
  box-sizing: border-box;
  border: 1px solid #EBEEF5;
}

::v-deep .local-modal-content .form-fields-container .el-row:last-child{
  margin-bottom: 0;
}

::v-deep .local-modal-content .modal-form-compact .el-row{
  margin-bottom: 6px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .modal-form-compact .el-input,
::v-deep .local-modal-content .modal-form-compact .el-select,
::v-deep .local-modal-content .modal-form-compact .el-date-picker{
  width: 140px;
  max-width: 140px;
}

::v-deep .local-modal-content .modal-form-compact .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
  font-size: 13px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-input__icon{
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-select .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-date-editor.el-input{
  height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-date-editor .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__content{
  margin-left: 0 !important;
  line-height: 28px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__label{
  text-align: left;
  padding-right: 6px;
  line-height: 28px;
  height: 28px;
  font-size: 13px;
  white-space: nowrap;
}

/* 紧急程度：保持与“申购状态”同款对齐（不改 Element 默认布局），仅保证不换行 */
::v-deep .local-modal-content .modal-form-compact .form-item-urgency .el-form-item__content {
  white-space: nowrap;
}

/* 仅隐藏“紧急程度”的必填星号（不影响其它必填项），且不改变布局对齐 */
::v-deep .local-modal-content .modal-form-compact .form-item-urgency .el-form-item__label:before {
  display: none !important;
  content: '' !important;
}

::v-deep .local-modal-content .modal-form-compact .form-item-urgency .el-input__inner {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

::v-deep .local-modal-content .modal-detail-section{
  margin-left: -20px;
  margin-right: -20px;
  width: calc(100% + 40px);
  box-sizing: border-box;
  margin-top: 4px;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

::v-deep .local-modal-content .modal-detail-section .detail-toolbar-row{
  margin-top: 0;
  margin-bottom: 0;
  padding-top: 12px;
  padding-bottom: 12px;
  box-sizing: border-box;
}

::v-deep .local-modal-content .table-wrapper{
  flex: 1;
  min-height: 0;
  overflow: auto;
  margin-top: 10px;
  padding-bottom: 4px;
}

::v-deep .local-modal-content .modal-detail-section .table-wrapper{
  margin-top: 0;
  overflow: hidden;
}

::v-deep .local-modal-content .modal-detail-section .el-table{
  width: 100%;
}

::v-deep .local-modal-content .el-table th {
  font-size: 15px !important;
  font-weight: 600 !important;
  background-color: #EBEEF5 !important;
}

::v-deep .local-modal-content .el-table th .cell {
  font-size: 15px !important;
  font-weight: 600 !important;
}

::v-deep .local-modal-content .el-table thead th {
  background-color: #EBEEF5 !important;
  font-size: 15px !important;
  font-weight: 600 !important;
}

::v-deep .local-modal-content .el-table thead th .cell {
  font-size: 15px !important;
  font-weight: 600 !important;
}

::v-deep .local-modal-content .el-table th.is-leaf {
  background-color: #EBEEF5 !important;
  font-size: 15px !important;
  font-weight: 600 !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table .el-table__body-wrapper {
  padding-bottom: 0;
  box-sizing: border-box;
  overflow-y: auto !important;
  overflow-x: auto !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::v-deep .local-modal-content .modal-detail-section .el-table .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.25);
  border-radius: 4px;
}

::v-deep .local-modal-content .modal-detail-section .el-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.06);
}

::v-deep .local-modal-content .modal-detail-section .el-table__footer-wrapper {
  position: relative;
  z-index: 10 !important;
  background-color: #fff !important;
  margin-top: 0;
  box-shadow: 0 -1px 0 #ebeef5;
  overflow: visible !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table__fixed-footer-wrapper {
  z-index: 11 !important;
  background-color: #fff !important;
  overflow: visible !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table__footer-wrapper td,
::v-deep .local-modal-content .modal-detail-section .el-table__fixed-footer-wrapper td {
  padding-top: 8px !important;
  padding-bottom: 10px !important;
  background-color: #fff !important;
}

::v-deep .local-modal-content:not(.template-dialog-content) {
  min-height: 0 !important;
  max-height: 100% !important;
  height: 100% !important;
}

::v-deep .local-modal-content .el-table .el-table__body-wrapper {
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 0, 0, 0.25) rgba(0, 0, 0, 0.06);
}

::v-deep .local-modal-content .modal-detail-section .table-wrapper .el-table .el-table__cell {
  white-space: nowrap !important;
  overflow: hidden !important;
}

::v-deep .local-modal-content .modal-detail-section .table-wrapper .el-table .cell {
  white-space: nowrap !important;
  overflow: hidden !important;
}

/* 弹窗动画效果 */
.modal-fade-enter-active, .modal-fade-leave-active {
  transition: opacity 0.3s ease;
}

.modal-fade-enter, .modal-fade-leave-to {
  opacity: 0;
}

.modal-zoom-enter-active, .modal-zoom-leave-active {
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  transform-origin: center center;
}

.modal-zoom-enter {
  opacity: 0;
  transform: scale(0.3) translateY(-50px);
}

.modal-zoom-leave-to {
  opacity: 0;
  transform: scale(0.8);
}

/* 表格样式优化 */
/* 勿作用于主列表 apply-main-table（行高/滚动条由到货验收对齐样式控制） */
.el-table:not(.apply-main-table) {
  border-radius: 4px;
  overflow: hidden;
}

.el-table:not(.apply-main-table) th {
  background-color: #F5F7FA !important;
  color: #606266 !important;
  font-weight: 600 !important;
  border-right: 1px solid #EBEEF5 !important;
  border-bottom: 1px solid #EBEEF5 !important;
}

.el-table:not(.apply-main-table) td {
  border-right: 1px solid #EBEEF5 !important;
  border-bottom: 1px solid #EBEEF5 !important;
}

.el-table:not(.apply-main-table) .cell {
  padding: 0 8px;
  line-height: 1.5;
}

/* 表单样式优化 */
.el-form-item {
  margin-bottom: 18px;
}

.el-form-item__label {
  color: #606266;
  font-weight: 500;
}

.apply-table-panel > .apply-main-table {
  border-radius: 0;
  box-shadow: none;
  margin-bottom: 0;
}

.apply-pager-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 12px;
  min-height: 0;
  padding: 0;
  box-sizing: border-box;
}
.apply-pager-bar .pagination-summary {
  flex: 1 1 auto;
  min-width: 200px;
  margin-left: 12px;
  padding-left: 4px;
  font-size: 13px;
  color: #606266;
}
.apply-pager-bar .pagination-summary .summary-label,
.apply-pager-bar .pagination-summary .summary-text {
  font-weight: 600;
  color: #606266;
}
.apply-pager-bar .pagination-summary .summary-amt {
  color: #f56c6c;
  font-weight: 600;
}

.mb8 {
  margin-top: 0 !important;
  margin-bottom: 8px !important;
}

</style>

<style>
/* 列表壳层：与到货验收（inWarehouse-apply-page）逐条对齐 */
html body .app-container.d-purchase-page {
  padding-top: 8px !important;
  padding-bottom: 8px !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
}

.app-container.d-purchase-page .local-modal-mask {
  left: -8px;
  right: -8px;
  width: auto;
  overflow: hidden;
}

html body .app-container.d-purchase-page .apply-main-table .el-table__header-wrapper th,
html body .app-container.d-purchase-page .apply-main-table .el-table__header-wrapper th.el-table__cell,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-header-wrapper th,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-header-wrapper th.el-table__cell,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-right-header-wrapper th,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-right-header-wrapper th.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
  box-sizing: border-box !important;
}
html body .app-container.d-purchase-page .apply-main-table .el-table__header-wrapper th .cell,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-header-wrapper th .cell,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-right-header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 20px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
  white-space: nowrap !important;
}
/* 明细框「科室 / 总金额」表头色（须在通用表头色之后） */
html body .app-container.d-purchase-page .apply-main-table .el-table__header-wrapper th.list-th-accent,
html body .app-container.d-purchase-page .apply-main-table .el-table__header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.d-purchase-page .apply-main-table .el-table__header-wrapper th.list-th-accent .cell,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent .cell {
  color: #513AEF !important;
}
html body .app-container.d-purchase-page .apply-main-table .caret-wrapper {
  height: 34px !important;
  width: 24px !important;
  flex-shrink: 0;
  vertical-align: middle !important;
}
html body .app-container.d-purchase-page .apply-main-table .sort-caret {
  left: 7px !important;
}
html body .app-container.d-purchase-page .apply-main-table .sort-caret.ascending {
  top: 5px !important;
}
html body .app-container.d-purchase-page .apply-main-table .sort-caret.descending {
  bottom: 7px !important;
}
html body .app-container.d-purchase-page .apply-main-table .el-table__body td.el-table__cell,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-body-wrapper td.el-table__cell,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-right .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
}
html body .app-container.d-purchase-page .apply-main-table .el-table__body td.el-table__cell > .cell,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-body-wrapper td.el-table__cell > .cell,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-right .el-table__body td.el-table__cell > .cell {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 22px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
}
html body .app-container.d-purchase-page .apply-main-table th.apply-index-col,
html body .app-container.d-purchase-page .apply-main-table td.apply-index-col {
  width: 55px !important;
  min-width: 55px !important;
  max-width: 55px !important;
}
html body .app-container.d-purchase-page .apply-main-table td.apply-col-billno.el-table__cell > .cell,
html body .app-container.d-purchase-page .apply-main-table .el-table__body td.apply-col-billno > .cell,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-body-wrapper td.apply-col-billno > .cell {
  justify-content: flex-start !important;
  text-align: left !important;
}
html body .app-container.d-purchase-page .apply-main-table th.apply-col-billno .cell {
  justify-content: center !important;
  text-align: center !important;
}
html body .app-container.d-purchase-page .apply-main-table td.apply-col-billno .el-button--text {
  justify-content: flex-start !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
}

/* 明细框底部：主表下探，滑动条下移贴紧翻页（负 margin，条在上层不被盖住） */
html body .app-container.d-purchase-page .apply-table-panel > .apply-main-table {
  margin-bottom: -8px !important;
  overflow: visible !important;
  position: relative !important;
  z-index: 3 !important;
}
html body .app-container.d-purchase-page .apply-main-table::before,
html body .app-container.d-purchase-page .apply-main-table::after {
  display: none !important;
  content: none !important;
  height: 0 !important;
  border: none !important;
}
html body .app-container.d-purchase-page .apply-main-table .el-table__body-wrapper {
  z-index: 5 !important;
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  position: relative !important;
}
html body .app-container.d-purchase-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
html body .app-container.d-purchase-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
html body .app-container.d-purchase-page .apply-main-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
html body .app-container.d-purchase-page .apply-main-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
  z-index: 6 !important;
  display: block !important;
}

html body .app-container.d-purchase-page .apply-pagination-wrap,
html body .app-container.d-purchase-page .apply-pagination-wrap.apply-pager-bar {
  flex: 0 0 auto !important;
  margin: 0 !important;
  padding: 8px 14px !important;
  position: relative !important;
  top: auto !important;
  line-height: 1 !important;
  box-sizing: border-box !important;
  background: #fff !important;
  border: none !important;
  border-top: none !important;
  border-radius: 0 0 10px 10px;
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
  gap: 0 12px !important;
  min-height: 0 !important;
  height: auto !important;
  max-height: none !important;
  z-index: 2 !important;
  overflow: hidden !important;
}
html body .app-container.d-purchase-page .apply-pagination-wrap .pagination-summary {
  margin: 0 !important;
  margin-left: 0 !important;
  padding: 0 !important;
  line-height: 28px !important;
  flex: 1 1 auto !important;
  color: #606266;
}
html body .app-container.d-purchase-page .apply-pagination-wrap .pagination-summary .summary-label,
html body .app-container.d-purchase-page .apply-pagination-wrap .pagination-summary .summary-text {
  font-weight: 600;
  color: #606266 !important;
}
html body .app-container.d-purchase-page .apply-pagination-wrap .pagination-summary .summary-amt {
  color: #f56c6c !important;
  font-weight: 600;
}
html body .app-container.d-purchase-page .apply-pagination-wrap .pagination-container {
  position: relative !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  margin-left: auto !important;
  padding: 0 !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  display: flex !important;
  align-items: center !important;
  justify-content: flex-end !important;
  overflow: visible !important;
  box-sizing: border-box !important;
  transform: none !important;
}
html body .app-container.d-purchase-page .apply-pagination-wrap .pagination-container .el-pagination {
  position: static !important;
  float: none !important;
  right: auto !important;
  top: auto !important;
  bottom: auto !important;
  left: auto !important;
  margin: 0 !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  height: 28px !important;
  line-height: 28px !important;
  font-weight: normal !important;
}
html body .app-container.d-purchase-page .apply-pagination-wrap .pagination-container .el-pagination .btn-prev,
html body .app-container.d-purchase-page .apply-pagination-wrap .pagination-container .el-pagination .btn-next,
html body .app-container.d-purchase-page .apply-pagination-wrap .pagination-container .el-pagination .el-pager li {
  min-width: 28px !important;
  height: 28px !important;
  line-height: 28px !important;
  margin: 0 3px !important;
  box-sizing: border-box !important;
}
html body .app-container.d-purchase-page .apply-pagination-wrap .pagination-container .el-pagination .el-pagination__sizes {
  margin-right: 8px !important;
}
html body .app-container.d-purchase-page .apply-pagination-wrap .pagination-container .el-pagination .el-pagination__sizes .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
}
html body .app-container.d-purchase-page .apply-pagination-wrap .pagination-container .el-pagination .el-pagination__total {
  margin-right: 8px !important;
  line-height: 28px !important;
}
html body .app-container.d-purchase-page .apply-pagination-wrap .pagination-container .el-pagination .el-pagination__jump {
  margin-left: 8px !important;
  margin-right: 0 !important;
  line-height: 28px !important;
}
html body .app-container.d-purchase-page .apply-pagination-wrap .pagination-container .el-pagination .el-pagination__editor .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
}

/* 弹窗打开时隐藏底层分页，避免遮罩下透出底栏 */
.app-container.d-purchase-page.is-modal-open .apply-pagination-wrap {
  display: none !important;
}
</style>
